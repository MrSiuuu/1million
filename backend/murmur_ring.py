import mmh3
import time

# ─────────────────────────────────────────────
# CONFIGURATION DE L'ANNEAU
# ─────────────────────────────────────────────

TOKEN_MAX = 1_000_000

# Limite pour éviter une boucle infinie si aucun suffixe ne convient
MAX_SUFFIX_SEARCH = 2_000_000

NODE_RANGES = {
    1: (0,       199_999),
    2: (200_000, 399_999),
    3: (400_000, 599_999),
    4: (600_000, 799_999),
    5: (800_000, 1_000_000),
}

# ─────────────────────────────────────────────
# FONCTIONS DE BASE
# ─────────────────────────────────────────────

def murmur3_token(key: str) -> int:
    """
    Transforme une clé (string) en token entier dans [0, 1_000_000].
    Utilise la librairie mmh3 (implémentation officielle Murmur3).
    """
    raw_hash = mmh3.hash(key, signed=False)
    return raw_hash % (TOKEN_MAX + 1)


def get_node_for_token(token: int) -> int:
    """
    Retourne le numéro du nœud (1 à 5) correspondant à un token.
    """
    for node_id, (t_start, t_end) in NODE_RANGES.items():
        if t_start <= token <= t_end:
            return node_id
    return 5  # fallback au cas où token = 1_000_000 exact


# ─────────────────────────────────────────────
# ALGORITHME PRINCIPAL
# ─────────────────────────────────────────────

def findMatchingSuffix(
    base_key: str,
    partition_index: int,
    target_node: int,
    previous_token: int = -1
) -> dict:
    """
    Trouve un suffixe à ajouter à base_key pour que :
    1. Le token de (base_key + suffixe) tombe dans la tranche du nœud cible
    2. Le token est strictement supérieur à previous_token (ordre préservé)

    Paramètres :
    - base_key       : la clé métier (ex: "Commande_Issa")
    - partition_index: l'index de partition (ex: 1, 2, 3...)
    - target_node    : le nœud cible (1 à 5)
    - previous_token : le token de la partition précédente (-1 si première)

    Retourne un dictionnaire avec :
    - suffix, final_key, token, node, iterations, time_ms
    """

    t_start, t_end = NODE_RANGES[target_node]
    # Aucun entier ne peut être > previous_token et ≤ t_end si previous_token ≥ t_end
    if previous_token >= t_end:
        raise ValueError(
            f"Impossible : previous_token ({previous_token}) ≥ fin de tranche nœud {target_node} ({t_end}). "
            "Réinitialise l'anneau ou change de nœud cible."
        )
    suffix_counter = 0
    iterations = 0
    start_time = time.perf_counter()

    while suffix_counter < MAX_SUFFIX_SEARCH:
        suffix = f"_{suffix_counter}"
        candidate_key = base_key + suffix
        token = murmur3_token(candidate_key)
        iterations += 1

        # Condition 1 : token dans la bonne tranche du nœud cible
        # Condition 2 : token > previous_token (ordre préservé)
        if t_start <= token <= t_end and token > previous_token:
            elapsed_ms = (time.perf_counter() - start_time) * 1000
            return {
                "suffix": suffix,
                "final_key": candidate_key,
                "token": token,
                "node": target_node,
                "iterations": iterations,
                "time_ms": round(elapsed_ms, 3)
            }

        suffix_counter += 1

    raise ValueError(
        "Aucun suffixe trouvé : tranche nœud pleine ou contrainte token > previous_token impossible. "
        f"Essaye un autre nœud cible ou réinitialise l'anneau (clé={base_key!r}, nœud={target_node})."
    )