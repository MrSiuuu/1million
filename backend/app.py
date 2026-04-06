from flask import Flask, request, jsonify
from flask_cors import CORS
from murmur_ring import findMatchingSuffix
from benchmark import run_benchmark
from datetime import datetime, timezone

app = Flask(__name__)
CORS(app)

# ─────────────────────────────────────────────
# ÉTAT DE L'ANNEAU (en mémoire)
# ─────────────────────────────────────────────

ring_state = {
    "node_1": [],
    "node_2": [],
    "node_3": [],
    "node_4": [],
    "node_5": [],
}

# ─────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────

@app.route("/api/find-suffix", methods=["POST"])
def find_suffix():
    """
    Trouve le suffixe pour placer une clé sur le bon nœud dans le bon ordre.
    """
    data = request.get_json(silent=True) or {}

    key             = data.get("key")
    partition_index = data.get("partition_index")
    target_node     = data.get("target_node")
    previous_token  = data.get("previous_token", -1)

    # Validation basique
    if not key or not partition_index or not target_node:
        return jsonify({"error": "Champs manquants : key, partition_index, target_node requis"}), 400

    if target_node not in range(1, 6):
        return jsonify({"error": "target_node doit être entre 1 et 5"}), 400

    try:
        result = findMatchingSuffix(key, partition_index, target_node, previous_token)
    except ValueError as e:
        return jsonify({"error": str(e)}), 422

    # Stocker dans l'anneau en mémoire
    node_key = f"node_{target_node}"
    ring_state[node_key].append({
        "key": result["final_key"],
        "token": result["token"],
        "partition": partition_index,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

    return jsonify(result), 200


@app.route("/api/ring-state", methods=["GET"])
def get_ring_state():
    """
    Retourne l'état actuel de l'anneau (tous les tokens stockés par nœud).
    """
    return jsonify(ring_state), 200


@app.route("/api/benchmark", methods=["POST"])
def benchmark():
    """
    Lance un benchmark sur une liste de clés vers un nœud cible.
    """
    data = request.get_json(silent=True) or {}

    keys        = data.get("keys", [])
    target_node = data.get("target_node", 2)

    if not keys:
        return jsonify({"error": "La liste keys est vide"}), 400

    if target_node not in range(1, 6):
        return jsonify({"error": "target_node doit être entre 1 et 5"}), 400

    try:
        results = run_benchmark(keys, target_node)
    except ValueError as e:
        return jsonify({"error": str(e)}), 422

    # Aligner avec POST /api/find-suffix : persister les insertions pour GET /api/ring-state
    for row in results["results"]:
        node_key = f"node_{target_node}"
        ring_state[node_key].append({
            "key": row["key"],
            "token": row["token"],
            "partition": row["partition"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

    return jsonify(results), 200


@app.route("/api/reset", methods=["POST"])
def reset():
    """
    Réinitialise l'anneau en mémoire.
    """
    for node_key in ring_state:
        ring_state[node_key] = []

    return jsonify({"success": True}), 200


# ─────────────────────────────────────────────
# LANCEMENT
# ─────────────────────────────────────────────

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
