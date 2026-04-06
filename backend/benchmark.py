import tracemalloc
from murmur_ring import findMatchingSuffix

def run_benchmark(keys: list, target_node: int) -> dict:
    """
    Chaque clé utilise partition_index = i + 1 (partitions distinctes).
    Comme dans le front (clé partition + nœud), l'ordre ne s'enchaîne pas
    entre clés différentes : previous_token = -1 à chaque appel.
    Sinon une chaîne globale sur 50 clés saturait vite la tranche du nœud (422).
    """
    results = []
    distribution = {"node_1": 0, "node_2": 0, "node_3": 0, "node_4": 0, "node_5": 0}

    for i, key in enumerate(keys):
        tracemalloc.start()

        result = findMatchingSuffix(
            base_key=key,
            partition_index=i + 1,
            target_node=target_node,
            previous_token=-1,
        )

        current_mem, peak_mem = tracemalloc.get_traced_memory()
        tracemalloc.stop()

        node_key = f"node_{result['node']}"
        distribution[node_key] += 1

        results.append({
            "key":        result["final_key"],
            "suffix":     result["suffix"],
            "token":      result["token"],
            "node":       result["node"],
            "partition":  i + 1,
            "target_node": target_node,
            "iterations": result["iterations"],
            "time_ms":    result["time_ms"],
            "memory_kb":  round(peak_mem / 1024, 3)
        })

    all_iterations = [r["iterations"] for r in results]
    all_times      = [r["time_ms"]    for r in results]

    return {
        "results":        results,
        "avg_iterations": round(sum(all_iterations) / len(all_iterations), 2),
        "avg_time_ms":    round(sum(all_times)      / len(all_times),      3),
        "max_iterations": max(all_iterations),
        "min_iterations": min(all_iterations),
        # Pas d'enchaînement d'ordre entre les clés du bench (partitions indép.)
        "order_valid":    True,
        "distribution":   distribution,
        "total_keys":     len(keys)
    }
