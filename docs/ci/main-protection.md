# Protection de main

La [règle active Protection de main](https://github.com/SecureClinic-Team/SecureClinic/rules/26001881) exige une Pull Request, au moins une approbation, la résolution des conversations et une approbation du dernier push par une autre personne. Elle révoque les anciennes approbations lors d’un push. Elle bloque la suppression de `main` et les force-pushes. Les checks actuellement exigés sont `backend-tests`, `frontend-build`, `mobile-check` et `gitleaks`.

## Mise à jour par un administrateur

1. Aller dans **Settings → Rules → Rulesets → Protection de main**. Garder **Enforcement status: Active** et la branche par défaut comme cible. Vérifier que les éventuelles exemptions autorisent uniquement le passage par une PR, sans push direct.
2. Garder **Require a pull request before merging** avec **Required approvals: 1**, la révocation des approbations obsolètes, l’approbation du dernier push et la résolution des conversations.
3. Sous **Require status checks to pass**, conserver les quatre contrôles actuels et leur source **GitHub Actions**.
4. Après intégration des applications, coordonner la mise à jour du démarrage Compose avec le responsable P2. Le workflow actuel recherche `docker-compose.yml` ou `compose.yml`. Le socle utilise `compose.yaml` et exige une clé Laravel et trois mots de passe éphémères en CI. Une fois l’intégration faite, ouvrir un run sur le dépôt et vérifier que les étapes de démarrage et de scan ont réellement réussi. Ajouter alors le check `dast-zap` depuis **Add checks**. Le [run observé sur la PR #43](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/48179516338/job/147878397894) marque le job réussi et indique que les étapes de scan ont été ignorées.
5. Après fusion de la [PR #37](https://github.com/SecureClinic-Team/SecureClinic/pull/37), vérifier les noms `larastan` et `sonarqube` sur un run réussi de la branche cible et les ajouter depuis **Add checks**. Ils sont verts sur la PR #37, encore ouverte et signalée en conflit lors de la revue du Sprint 0.
6. Enregistrer et vérifier la liste des checks exigés sur une PR vers `main`.

Le JSON versionné est un instantané de configuration. Les modifications à distance se font dans GitHub après accord de l’équipe.
