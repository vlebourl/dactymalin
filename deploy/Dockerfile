# L'image que Coolify « construit » en production : elle ne construit rien.
#
# L'image réelle (le `Dockerfile` de la racine) est construite et publiée par
# le workflow `Vérifications` à chaque commit de `main`, sous l'étiquette de
# son SHA. Coolify n'a plus qu'à la télécharger : construire sur la machine qui
# sert le site le ralentissait pendant tout le déploiement.
#
# `SOURCE_COMMIT` est le SHA que Coolify déploie ; il n'arrive ici que si le
# réglage « Include Source Commit in Build » de l'application est activé.
ARG SOURCE_COMMIT
FROM ghcr.io/vlebourl/dactymalin:${SOURCE_COMMIT}
