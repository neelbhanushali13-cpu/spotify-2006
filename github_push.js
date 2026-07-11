const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const CLIENT_ID = '178c6fc778ccc68e1d6a'; // GitHub CLI Client ID
const REPO_NAME = 'spotify-2006';
const WORKSPACE_DIR = 'c:\\Users\\Neel Bhanushali\\OneDrive\\Desktop\\Desktop\\spotify-2006';

async function main() {
  console.log('Initiating GitHub Device Flow...');
  try {
    // 1. Request device code
    const deviceCodeResponse = await fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'GitHub-CLI'
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        scope: 'repo'
      }).toString()
    });
    
    if (!deviceCodeResponse.ok) {
      throw new Error(`Failed to request device code: ${deviceCodeResponse.statusText}`);
    }
    
    const deviceCodeData = await deviceCodeResponse.json();
    const { device_code, user_code, verification_uri, interval, expires_in } = deviceCodeData;
    
    console.log('\n==================================================');
    console.log('ACTION REQUIRED: GitHub Authentication');
    console.log(`Please open this URL in your browser:\n  ${verification_uri}`);
    console.log(`And enter the following code:\n  ${user_code}`);
    console.log('==================================================\n');
    
    // Write code details to a file
    fs.writeFileSync(path.join(__dirname, 'auth_info.json'), JSON.stringify({
      verification_uri,
      user_code
    }));
    
    // Poll for the access token
    console.log('Waiting for authorization...');
    let token = null;
    const pollInterval = (interval || 5) * 1000;
    const endTime = Date.now() + (expires_in || 900) * 1000;
    
    while (Date.now() < endTime) {
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: CLIENT_ID,
          device_code,
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
        }).toString()
      });
      
      if (!tokenResponse.ok) {
        console.log('Polling failed, retrying...');
        continue;
      }
      
      const tokenData = await tokenResponse.json();
      if (tokenData.access_token) {
        token = tokenData.access_token;
        break;
      }
      
      if (tokenData.error) {
        if (tokenData.error === 'authorization_pending') {
          process.stdout.write('.');
          continue;
        } else if (tokenData.error === 'slow_down') {
          console.log('\nSlowing down polling...');
          await new Promise(resolve => setTimeout(resolve, pollInterval));
        } else {
          throw new Error(`OAuth error: ${tokenData.error_description || tokenData.error}`);
        }
      }
    }
    
    if (!token) {
      throw new Error('Device flow timed out or user denied access.');
    }
    
    console.log('\nSuccessfully authorized!');
    
    // 2. Get user info
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'Antigravity-IDE-Agent'
      }
    });
    
    if (!userResponse.ok) {
      throw new Error(`Failed to get user info: ${userResponse.statusText}`);
    }
    
    const userData = await userResponse.json();
    const username = userData.login;
    console.log(`Authenticated as GitHub user: ${username}`);
    
    // 3. Create repository
    console.log(`Creating public repository "${REPO_NAME}"...`);
    const createRepoResponse = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'Antigravity-IDE-Agent'
      },
      body: JSON.stringify({
        name: REPO_NAME,
        private: false,
        description: 'Spotify 2006 clone/project'
      })
    });
    
    if (createRepoResponse.status === 422) {
      console.log(`Repository "${REPO_NAME}" might already exist. Proceeding to configure remote and push anyway...`);
    } else if (!createRepoResponse.ok) {
      const errorData = await createRepoResponse.json().catch(() => ({}));
      throw new Error(`Failed to create repository: ${errorData.message || createRepoResponse.statusText}`);
    } else {
      console.log(`Repository "${REPO_NAME}" created successfully on GitHub!`);
    }
    
    // 4. Git setup and push
    console.log('Configuring local git repository and pushing...');
    
    try {
      execSync('git config user.name', { cwd: WORKSPACE_DIR });
    } catch {
      console.log('Setting temporary git user.name...');
      execSync(`git config --local user.name "${userData.name || username}"`, { cwd: WORKSPACE_DIR });
    }
    
    try {
      execSync('git config user.email', { cwd: WORKSPACE_DIR });
    } catch {
      console.log('Setting temporary git user.email...');
      execSync(`git config --local user.email "${userData.email || (username + '@users.noreply.github.com')}"`, { cwd: WORKSPACE_DIR });
    }
    
    // Commit files
    execSync('git add -A', { cwd: WORKSPACE_DIR, stdio: 'inherit' });
    
    let hasCommits = false;
    try {
      const status = execSync('git status --porcelain', { cwd: WORKSPACE_DIR }).toString().trim();
      if (status) {
        execSync('git commit -m "Initial commit of Spotify 2006 project"', { cwd: WORKSPACE_DIR, stdio: 'inherit' });
      }
      hasCommits = true;
    } catch (e) {
      console.log('Committing failed or no changes to commit. Checking if commits already exist...');
      try {
        execSync('git log -1', { cwd: WORKSPACE_DIR });
        hasCommits = true;
      } catch {
        console.log('No commits exist in repository.');
      }
    }
    
    if (!hasCommits) {
      throw new Error('No commits to push and failed to create initial commit.');
    }
    
    // Set branch to main
    execSync('git branch -M main', { cwd: WORKSPACE_DIR });
    
    // Remove existing origin remote if it exists
    try {
      execSync('git remote remove origin', { cwd: WORKSPACE_DIR });
    } catch {}
    
    // Add remote with token embedded for authentication
    const authUrl = `https://oauth2:${token}@github.com/${username}/${REPO_NAME}.git`;
    execSync(`git remote add origin ${authUrl}`, { cwd: WORKSPACE_DIR });
    
    // Push
    console.log('Pushing to GitHub...');
    execSync('git push -u origin main', { cwd: WORKSPACE_DIR, stdio: 'inherit' });
    
    // Clean up: Reset remote URL to not include the token in plaintext config
    const cleanUrl = `https://github.com/${username}/${REPO_NAME}.git`;
    execSync(`git remote set-url origin ${cleanUrl}`, { cwd: WORKSPACE_DIR });
    
    console.log('\n==================================================');
    console.log('SUCCESS! Repository pushed successfully.');
    console.log(`GitHub Repository URL: ${cleanUrl}`);
    console.log('==================================================\n');
    
  } catch (error) {
    console.error('\nError occurred:', error.message);
    process.exit(1);
  }
}

main();
