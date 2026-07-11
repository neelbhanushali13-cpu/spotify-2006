const fs = require('fs');
const path = require('path');
const https = require('https');

const songsToDownload = [
  { name: 'dil_chahta_hai.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/1.%20Dil%20Chahta%20Hai%20-%20hindiganadownload.com.mp3' },
  { name: 'jaane_kyon.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/2.%20Jaane%20Kyon%20-%20hindiganadownload.com.mp3' },
  { name: 'woh_ladki.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/3.%20Woh%20Ladki%20Hai%20Kahan%20-%20hindiganadownload.com.mp3' },
  { name: 'kaisi_hai_rut.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/4.%20Kaisi%20Hai%20Yeh%20Rut%20-%20hindiganadownload.com.mp3' },
  { name: 'koi_kahe.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/5.%20Koi%20Kahe%20Kehta%20Rahe%20-%20hindiganadownload.com.mp3' },
  { name: 'akash_theme.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/6.%20Akash%27s%20Love%20Theme%20-%20hindiganadownload.com.mp3' },
  { name: 'tanhayee.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/7.%20Tanhayee%20-%20hindiganadownload.com.mp3' },
  { name: 'dil_chahta_reprise.mp3', url: 'https://archive.org/download/dil-chahta-hai-2001-movie-songs-hindiganadownload.com/Dil%20Chahta%20Hai/8.%20Dil%20Chahta%20Hai%20%28reprise%29%20-%20hindiganadownload.com.mp3' }
];

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    
    function getUrl(targetUrl) {
      https.get(targetUrl, (response) => {
        // Follow redirects (301, 302, 307, 308)
        if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
          response.resume(); // consume response buffer
          getUrl(response.headers.location);
          return;
        }
        
        if (response.statusCode !== 200) {
          reject(new Error(`Failed to download: Status Code ${response.statusCode}`));
          return;
        }
        
        response.pipe(file);
        file.on('finish', () => {
          file.close(resolve);
        });
      }).on('error', (err) => {
        fs.unlink(dest, () => reject(err));
      });
    }
    
    getUrl(url);
  });
}

async function ensureSongsDownloaded() {
  const songsDir = path.join(__dirname, 'public', 'songs');
  if (!fs.existsSync(songsDir)) {
    fs.mkdirSync(songsDir, { recursive: true });
  }

  console.log('Checking local MP3 audio assets (original vocal tracks)...');
  for (const song of songsToDownload) {
    const dest = path.join(songsDir, song.name);
    // Overwrite any empty or corrupted files
    const isFileExist = fs.existsSync(dest);
    let size = 0;
    if (isFileExist) {
      const stats = fs.statSync(dest);
      size = stats.size;
    }
    
    // Download if it does not exist or size is 0 bytes (which indicates previous failure)
    if (!isFileExist || size === 0) {
      console.log(`Downloading original vocal track: "${song.name}"...`);
      try {
        await downloadFile(song.url, dest);
        console.log(`Successfully cached vocal audio: "${song.name}"`);
      } catch (err) {
        console.error(`Failed to download "${song.name}":`, err.message);
      }
    }
  }
  console.log('Audio asset check complete.');
}

module.exports = { ensureSongsDownloaded };
