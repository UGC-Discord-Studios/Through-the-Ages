const fs = require('fs');
const path = require('path');

/**
 * Lists zip backups in a profile's backups directory, newest first.
 * @param {string} profileDir
 * @returns {Array<{ name: string, path: string, size: number, mtime: number }>}
 */
function listBackups(profileDir) {
  const backupDir = path.join(profileDir, 'backups');
  if (!fs.existsSync(backupDir)) return [];

  try {
    return fs.readdirSync(backupDir)
      .filter((f) => f.endsWith('.zip'))
      .map((f) => {
        const fullPath = path.join(backupDir, f);
        const stat = fs.statSync(fullPath);
        return {
          name: f,
          path: fullPath,
          size: stat.size,
          mtime: stat.mtimeMs
        };
      })
      .sort((a, b) => b.mtime - a.mtime);
  } catch (err) {
    console.error('Failed to list backups:', err);
    return [];
  }
}

/**
 * Safely deletes a backup zip inside the profile's backups directory.
 * @param {string} profileDir
 * @param {string} fileName
 * @returns {{ success: boolean, error?: string }}
 */
function deleteBackup(profileDir, fileName) {
  if (!fileName || typeof fileName !== 'string' || !fileName.endsWith('.zip')) {
    return { success: false, error: 'Invalid backup filename.' };
  }

  const backupDir = path.resolve(profileDir, 'backups');
  const target = path.resolve(backupDir, path.basename(fileName));
  if (!target.startsWith(backupDir + path.sep)) {
    return { success: false, error: 'Invalid backup path.' };
  }

  try {
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Keeps only the most recent `maxKeep` zip backups in the profile's backups directory.
 * @param {string} profileDir
 * @param {number} maxKeep
 */
function pruneBackups(profileDir, maxKeep = 15) {
  const backups = listBackups(profileDir);
  if (backups.length <= maxKeep) return 0;

  let deleted = 0;
  for (const b of backups.slice(maxKeep)) {
    try {
      fs.unlinkSync(b.path);
      deleted++;
    } catch (err) {
      console.error('Failed to prune backup:', b.name, err);
    }
  }
  return deleted;
}

module.exports = { listBackups, deleteBackup, pruneBackups };
