#!/bin/bash
# CareerQuest GitHub Setup Script
# Replace YOUR_USERNAME with your actual GitHub username

echo "🚀 Setting up CareerQuest GitHub repository..."

# Check if we're in the right directory
if [ ! -f "server.js" ]; then
    echo "❌ Error: Please run this script from the CareerQuest project directory"
    exit 1
fi

# Prompt for GitHub username
read -p "Enter your GitHub username: " GITHUB_USERNAME

if [ -z "$GITHUB_USERNAME" ]; then
    echo "❌ Error: GitHub username cannot be empty"
    exit 1
fi

echo "📡 Adding remote origin..."
git remote add origin https://github.com/$GITHUB_USERNAME/CareerQuest.git

echo "🌿 Renaming branch to main..."
git branch -M main

echo "📤 Pushing to GitHub..."
git push -u origin main

echo ""
echo "✅ Success! Your repository is now live at:"
echo "🔗 https://github.com/$GITHUB_USERNAME/CareerQuest"
echo ""
echo "📋 Clone link for sharing:"
echo "git clone https://github.com/$GITHUB_USERNAME/CareerQuest.git"