#!/bin/bash
FILES=(
  "storyData"
  "MoroccanSatireGallery"
  "BezmenovBlueprintDossier"
  "PlayCharactersManager"
  "ImmersivePlayer"
  "StoryboardViewer"
  "Soundboard"
  "ScenarioTemplatesManager"
  "ProjectsManager"
  "ProjectShareModal"
  "pdfExportService"
)

echo "| File | Used by others? |"
echo "| --- | --- |"

for file in "${FILES[@]}"; do
  # Search for the component/service name in the project
  count=$(grep -r "$file" . --exclude-dir=".git" --exclude="check_files_v3.sh" --exclude="*.lock" | wc -l)
  
  # For List A, the number of occurrences should be minimal if only imported by itself or not at all.
  # If a file is imported, it will appear in the importing file and the file itself.
  
  if [ "$count" -gt 5 ]; then
    echo "| $file | Yes ($count occurrences) |"
  else
    echo "| $file | No/Unlikely ($count occurrences) |"
  fi
done
