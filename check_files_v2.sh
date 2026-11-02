#!/bin/bash
FILES=(
  "storyData.ts"
  "components/MoroccanSatireGallery.tsx"
  "components/BezmenovBlueprintDossier.tsx"
  "components/PlayCharactersManager.tsx"
  "components/ImmersivePlayer.tsx"
  "components/StoryboardViewer.tsx"
  "components/Soundboard.tsx"
  "components/ScenarioTemplatesManager.tsx"
  "components/ProjectsManager.tsx"
  "components/ProjectShareModal.tsx"
  "services/pdfExportService.ts"
)

echo "| File | Used by others? |"
echo "| --- | --- |"

for file in "${FILES[@]}"; do
  # Get filename from path
  filename=$(basename "$file")
  
  # Search for the filename in the project, ignoring the file itself and the script
  count=$(grep -r "$filename" . --exclude="$filename" --exclude="check_files_v2.sh" | grep -v ".git" | wc -l)
  
  if [ "$count" -gt 0 ]; then
    echo "| $file | Yes ($count occurrences) |"
  else
    echo "| $file | No |"
  fi
done
