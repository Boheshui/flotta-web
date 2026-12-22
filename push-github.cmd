@echo off
cd /d "%~dp0"
gh auth status || (pause & exit /b 1)
if not exist .git (
 git init -b main || exit /b 1
 git add .gitignore index.html package.json package-lock.json public/src setup.cjs README.md *.cmd || exit /b 1
 git -c user.name=FLOTTA -c user.email=flotta@users.noreply.github.com commit -m "Build FLOTTA V16 static website" || exit /b 1
)
gh auth setup-git && gh repo create flotta-web --private --source=. --remote=origin --push
pause
