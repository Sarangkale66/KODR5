# Linux Commands for Deployment (Beginner Guide)

Only the Linux commands you actually need to deploy a **Node.js** or **Python** app on a server (Ubuntu).

---

## 1. Navigation (Move Around)

| Command | What it does |
| --- | --- |
| `pwd` | Shows the current folder path. |
| `ls` | Lists files in the current folder. |
| `ls -la` | Lists all files, including hidden files like `.env`. |
| `cd server` | Goes inside the `server` folder. |
| `cd ..` | Goes back one folder. |
| `cd ~` | Goes to your home folder. |
| `clear` | Clears the terminal screen. |

---

## 2. Files & Folders

| Command | What it does |
| --- | --- |
| `mkdir app` | Creates a new folder named `app`. |
| `mkdir -p a/b/c` | Creates nested folders at once. |
| `touch .env` | Creates an empty file named `.env`. |
| `cp a.txt b.txt` | Copies `a.txt` to `b.txt`. |
| `mv old.txt new.txt` | Renames or moves a file. |
| `rm file.txt` | Deletes a file. |
| `rm -rf folder` | Deletes a folder and everything inside it. *(Use carefully.)* |

---

## 3. Read & Edit Files

| Command | What it does |
| --- | --- |
| `cat .env` | Prints the full content of a file. |
| `head -n 20 app.log` | Shows the first 20 lines of a file. |
| `tail -f app.log` | Shows live logs as they update (`Ctrl + C` to exit). |
| `nano .env` | Opens a simple editor inside the terminal. |

**How to save & exit `nano`:**
1. Press `Ctrl + O`, then `Enter` (save).
2. Press `Ctrl + X` (exit).

---

## 4. Admin (`sudo`) & Permissions

| Command | What it does |
| --- | --- |
| `sudo <command>` | Runs a command as Admin (root). |
| `chmod 600 key.pem` | Locks your SSH key file (required for SSH). |
| `chmod +x deploy.sh` | Makes a shell script runnable. |

---

## 5. Install Software (Ubuntu)

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install git curl -y
```

- `apt update` → Refreshes the package list.
- `apt upgrade -y` → Updates installed packages.
- `apt install <name> -y` → Installs a new package without asking `y/n`.

---

## 6. Connect to Server & Copy Files

```bash
# Connect to your server (EC2)
ssh -i key.pem ubuntu@<SERVER_IP>

# Copy a file from your PC to the server
scp -i key.pem .env ubuntu@<SERVER_IP>:/home/ubuntu/app/
```

- `ssh` → Logs into the remote Linux server.
- `scp` → Uploads files from your laptop to the server.
- `exit` → Logs out of the server.

---

## 7. Check App, Ports & Server Health

| Command | What it does |
| --- | --- |
| `ps aux \| grep node` | Finds running Node.js processes. |
| `kill -9 <PID>` | Force stops a process by its ID. |
| `ss -tulnp` | Shows which apps are using which ports. |
| `free -h` | Shows used and free RAM. |
| `df -h` | Shows used and free disk space. |
| `curl http://localhost:3000/health` | Tests if your app is responding. |

---

## 8. Manage Services (`systemctl`)

Used for tools like Nginx, Caddy, or PostgreSQL.

```bash
sudo systemctl status nginx
sudo systemctl start nginx
sudo systemctl stop nginx
sudo systemctl restart nginx
```

---

## 9. Quick Deploy Cheatsheet

### Node.js App
```bash
git clone <REPO_URL>
cd <PROJECT_FOLDER>
npm install          # or: pnpm install
npm run build        # only if TypeScript
node dist/server.js  # or use pm2 for background
```

### Python App
```bash
git clone <REPO_URL>
cd <PROJECT_FOLDER>
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

---

## Handy Shortcuts

- `Ctrl + C` → Stops the running command.
- `Tab` → Auto-completes file and folder names.
- `↑` / `↓` arrows → Repeats previous commands.
