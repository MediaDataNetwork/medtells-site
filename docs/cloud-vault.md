# MEDTells Cloud Vault — private Google Drive setup

Status: master folder and 12 subfolders created and verified private on 2026-12-14. Folder setup script is retained for recovery/reference only; do not rerun unnecessarily. Account quota and authenticated Orchestrator deployment are not verified.
Use existing Google Drive quota for nonclinical corporate documents, authorized media and sanitized backups. No paid Cloud billing account, API key, or new hosting purchase is required for the folder-only setup. Existing plan limits and Apps Script quotas still apply.

## Recovery or new-account setup (not needed for the existing vault)
1. Sign in to the correct MEDTells Google account. At https://script.google.com/ create a new project.
2. Paste the contents of tools/cloud-vault/setup.gs, save, choose setupMEDTellsCloudVault and run. Review Google's Drive permission prompt; approve only in the intended account. Do not deploy as a web app.
3. Open the vault URL in the execution log, verify the 12 subfolders and inspect Manage access. Keep general access Restricted. Existing shared or duplicate folders cause the script to stop; it does not modify sharing or remove files.
4. Check available capacity at https://one.google.com/storage. Verify permissions manually; automated folder checks are not a complete effective-access audit.
5. For staff access, review and grant least-privilege named-user permissions directly in Drive per folder, not public links. Do not use a public website as a proxy.

## Orchestrator integration
The first release adds a nonclinical storage setup guide to the public staff entry page; this is not authenticated file management. No private folder ID, link, OAuth token or credential belongs in public source. After authorization, configure the private authenticated staff application with a verified storage destination and separately test role-based access. Direct Drive navigation does not itself provide MEDTells authentication or audit.
Do not store PHI, identifiable child information, clinical exports, passwords, secrets or unsanitized production backups in this consumer account. Check vendor confidentiality, storage location, retention, media rights and independent backup requirements. Do not treat Drive as a database or public video streaming origin.