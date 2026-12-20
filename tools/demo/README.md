# Chaîne d'outils de la démo « Le Potager de Bleuet »

1. Télécharger les modèles Poly Haven (glTF 1k) via l'API `https://api.polyhaven.com/files/<id>` dans un dossier.
2. `blender -b --python build_garden.py -- <dossier> ../../game/demo/assets/jardin.glb`
3. `blender -b --python animate_duck.py -- microduck.glb ../../game/demo/assets/caneton.glb`
4. Ouvrir `game/demo/` (Three.js, aucune compilation).

Hunyuan3D et UniRig (Hugging Face ZeroGPU) demandent un jeton `HF_TOKEN` : à brancher à l'étape 2 quand il sera disponible.
