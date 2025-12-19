import os
import json
import re

def get_posts_from_dir(base_dir):
    """Get posts from a directory."""
    posts = []
    if not os.path.exists(base_dir):
        print(f"Warning: Directory {base_dir} does not exist.")
        return posts

    # Get all directories in the base folder
    dirs = [d for d in os.listdir(base_dir) if os.path.isdir(os.path.join(base_dir, d)) and not d.startswith('.')]
    
    # Sort directories to maintain order (assuming date prefix helps)
    dirs.sort(reverse=True)

    for d in dirs:
        full_path = os.path.join(base_dir, d)
        # Check if directory contains images
        files = [f for f in os.listdir(full_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        if not files:
            continue
            
        # Sort files numerically if possible (1.png, 2.png, etc.)
        files.sort(key=lambda x: int(re.search(r'\d+', x).group()) if re.search(r'\d+', x) else x)
        
        # Extract date and title from folder name (expected format: "YYYY-MM-DD Title")
        match = re.match(r'(\d{4}-\d{2}-\d{2})\s*(?:-\s*)?(.*)', d)
        if match:
            date = match.group(1)
            title = match.group(2)
        else:
            date = ""
            title = d

        posts.append({
            "folder": f"{base_dir}/{d}",
            "title": title,
            "date": date,
            "images": files,
            "cover": files[0] if files else ""
        })
    
    return posts

if __name__ == "__main__":
    all_data = {
        "bioinforma2": get_posts_from_dir("Bioinforma2"),
        "bioinfocomms": get_posts_from_dir("BioinfoComms")
    }
    
    with open('posts.json', 'w') as f:
        json.dump(all_data, f, indent=2)
    print(f"Generated posts.json with {len(all_data['bioinforma2'])} Bioinforma2 posts and {len(all_data['bioinfocomms'])} BioinfoComms posts.")
