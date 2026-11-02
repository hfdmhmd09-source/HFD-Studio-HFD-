# Check components
for f in components/*.tsx; do
  name=$(basename "$f" .tsx)
  count=$(grep -r "$name" . --exclude="$f" --exclude-dir=".git" --exclude="*.lock" | wc -l)
  if [ "$count" -eq 0 ]; then
    size=$(du -h "$f" | cut -f1)
    echo "Unused component: $f (Size: $size)"
  fi
done

# Check services
for f in services/*.ts; do
  name=$(basename "$f" .ts)
  count=$(grep -r "$name" . --exclude="$f" --exclude-dir=".git" --exclude="*.lock" | wc -l)
  if [ "$count" -eq 0 ]; then
    size=$(du -h "$f" | cut -f1)
    echo "Unused service: $f (Size: $size)"
  fi
done
