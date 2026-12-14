/**
 * Run setupMEDTellsCloudVault once from your own Google Apps Script account.
 * Creates folders only in My Drive. No sharing changes, external requests,
 * file uploads, payments, web app deployment, or clinical information.
 * Requires Google Drive authorization. Never run under a patient account.
 */
function setupMEDTellsCloudVault() {
  const name = 'MEDTells Cloud Vault';
  const root = DriveApp.getRootFolder();
  const names = ['01 - Corporate Documents','02 - Vendor Agreements','03 - Investor Relations','04 - Marketing and Sales','05 - Autism 360 Resources','06 - MEDTells Television','07 - Training and Education','08 - Software Backups','09 - Security and Compliance','10 - Business Operations','11 - GIGANZO Senior 360','12 - GreenBridge Mobile'];
  function findOrCreate(parent, label) {
    const found = parent.getFoldersByName(label);
    if (found.hasNext()) {
      const folder = found.next();
      if (found.hasNext()) throw new Error('Duplicate folders: ' + label + '. Resolve manually.');
      if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE || folder.getEditors().length || folder.getViewers().length) throw new Error('Existing folder is shared or privacy cannot be confirmed: ' + label);
      return folder;
    }
    return parent.createFolder(label);
  }
  const vault = findOrCreate(root, name);
  names.forEach(label => findOrCreate(vault, label));
  console.log('Open your MEDTells Cloud Vault: ' + vault.getUrl());
}
