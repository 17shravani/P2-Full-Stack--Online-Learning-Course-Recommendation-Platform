# AuraLearn AI: Auto-Push helper script for GitHub
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "   AuraLearn AI: Automatic GitHub Push Command Center    " -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan

$gitPath = "C:\Program Files\Git\cmd\git.exe"
if (-not (Test-Path $gitPath)) {
    Write-Host "❌ Error: Git is not installed or not found at $gitPath." -ForegroundColor Red
    Exit
}

# 1. Initialize Git if not already done
if (-not (Test-Path ".git")) {
    Write-Host "🚀 Initializing empty Git repository..." -ForegroundColor Yellow
    & $gitPath init
}

# 2. Configure default commit details
Write-Host "⚙️ Configuring local Git user details..." -ForegroundColor Yellow
& $gitPath config user.name "Shravani"
& $gitPath config user.email "17shravani@users.noreply.github.com"

# 3. Stage all files
Write-Host "📦 Staging all files..." -ForegroundColor Yellow
& $gitPath add .

# 4. Commit changes
Write-Host "💾 Creating commit..." -ForegroundColor Yellow
& $gitPath commit -m "Initial commit: AuraLearn AI complete full-stack platform with hybrid recommender and live preview"

# 5. Remote and Branch Configuration
$remoteUrl = "https://github.com/17shravani/P2-Full-Stack--Online-Learning-Course-Recommendation-Platform.git"
Write-Host "🔗 Aligning remote origin to $remoteUrl..." -ForegroundColor Yellow
& $gitPath remote remove origin 2>$null
& $gitPath remote add origin $remoteUrl
& $gitPath branch -M main

# 6. Push to GitHub
Write-Host "📡 Pushing codebase to main branch..." -ForegroundColor Yellow
Write-Host "💡 NOTE: If a GitHub login window pops up, please authenticate to allow the transfer!" -ForegroundColor Cyan
& $gitPath push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "🎉 SUCCESS! All files have been successfully pushed to your GitHub repository!" -ForegroundColor Green
    Write-Host "URL: https://github.com/17shravani/P2-Full-Stack--Online-Learning-Course-Recommendation-Platform" -ForegroundColor Green
} else {
    Write-Host "⚠️ PUSH FAILED. Please ensure you have created the empty repository on GitHub first!" -ForegroundColor Red
    Write-Host "Go to: https://github.com/new" -ForegroundColor Yellow
    Write-Host "Name it: P2-Full-Stack--Online-Learning-Course-Recommendation-Platform" -ForegroundColor Yellow
}
Write-Host "=========================================================" -ForegroundColor Cyan
