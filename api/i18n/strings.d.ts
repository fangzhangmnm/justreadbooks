export type Lang = "zh" | "en";
export declare const S: {
    readonly "common.ok": {
        readonly zh: "确定";
        readonly en: "OK";
    };
    readonly "common.cancel": {
        readonly zh: "取消";
        readonly en: "Cancel";
    };
    readonly "common.close": {
        readonly zh: "关闭";
        readonly en: "Close";
    };
    readonly "common.later": {
        readonly zh: "稍后";
        readonly en: "Later";
    };
    readonly "ui.appTitle": {
        readonly zh: "读书";
        readonly en: "JustReadBooks";
    };
    readonly "ui.shelf": {
        readonly zh: "书架";
        readonly en: "Shelf";
    };
    readonly "ui.chapters": {
        readonly zh: "目录";
        readonly en: "Chapters";
    };
    readonly "ui.settings": {
        readonly zh: "设置";
        readonly en: "Settings";
    };
    readonly "ui.cloud": {
        readonly zh: "云端";
        readonly en: "Cloud";
    };
    readonly "ui.readerAria": {
        readonly zh: "阅读区";
        readonly en: "Reader";
    };
    readonly "ui.busy": {
        readonly zh: "处理中…";
        readonly en: "Working…";
    };
    readonly "ui.busyHint": {
        readonly zh: "请稍候";
        readonly en: "Please wait";
    };
    readonly "ui.busyAria": {
        readonly zh: "处理中";
        readonly en: "Working";
    };
    readonly "ui.updateText": {
        readonly zh: "有新版本";
        readonly en: "Update available";
    };
    readonly "ui.updateReload": {
        readonly zh: "刷新";
        readonly en: "Reload";
    };
    readonly "ui.updateDismiss": {
        readonly zh: "忽略";
        readonly en: "Dismiss";
    };
    readonly "ui.sheetInput2Ph": {
        readonly zh: "再次输入以确认";
        readonly en: "Repeat to confirm";
    };
    readonly "ui.landingTitle": {
        readonly zh: "还没有打开的书";
        readonly en: "No book open";
    };
    readonly "ui.landingHint": {
        readonly zh: "去书架挑一本，或把 txt 拖进来。";
        readonly en: "Pick one from the shelf, or drop a .txt here.";
    };
    readonly "ui.openShelf": {
        readonly zh: "打开书架";
        readonly en: "Open shelf";
    };
    readonly "ui.dropHint": {
        readonly zh: "松手上传到当前文件夹";
        readonly en: "Drop to upload into this folder";
    };
    readonly "ui.uploadTxt": {
        readonly zh: "上传 txt";
        readonly en: "Upload .txt";
    };
    readonly "err.dismissHint": {
        readonly zh: "点击关闭";
        readonly en: "tap to dismiss";
    };
    readonly "err.cloudNetwork": {
        readonly zh: "云端连不上（网络问题），稍后再试。";
        readonly en: "Cloud unreachable (network problem), try again later.";
    };
    readonly "gal.title": {
        readonly zh: "书架";
        readonly en: "Shelf";
    };
    readonly "gal.aria": {
        readonly zh: "书架";
        readonly en: "Shelf";
    };
    readonly "gal.back": {
        readonly zh: "回到阅读";
        readonly en: "Back to reading";
    };
    readonly "gal.trash": {
        readonly zh: "回收站";
        readonly en: "Trash";
    };
    readonly "gal.aside": {
        readonly zh: "回收站和备份箱";
        readonly en: "Trash and backups";
    };
    readonly "gal.backup": {
        readonly zh: "备份箱";
        readonly en: "Backups";
    };
    readonly "gal.trashBack": {
        readonly zh: "回到书架";
        readonly en: "Back to shelf";
    };
    readonly "gal.settings": {
        readonly zh: "设置";
        readonly en: "Settings";
    };
    readonly "gal.refresh": {
        readonly zh: "刷新云端";
        readonly en: "Refresh cloud";
    };
    readonly "galx.emptyNone": {
        readonly zh: "书架还是空的。把 txt 拖进来，或在 OneDrive 的 Apps/JustReadBooks 里放书。";
        readonly en: "The shelf is empty. Drop a .txt here, or put books into OneDrive › Apps › JustReadBooks.";
    };
    readonly "galx.emptyFolder": {
        readonly zh: "「{f}」是空的";
        readonly en: "“{f}” is empty";
    };
    readonly "galx.emptyTrash": {
        readonly zh: "回收站是空的。";
        readonly en: "Trash is empty.";
    };
    readonly "galx.tileActive": {
        readonly zh: "在读";
        readonly en: "Reading";
    };
    readonly "galx.otherFile": {
        readonly zh: "文件（不是 txt）";
        readonly en: "File (not .txt)";
    };
    readonly "galx.firstFrameFailed": {
        readonly zh: "书架读取失败（详见诊断日志）";
        readonly en: "Shelf listing failed (see diagnostic log)";
    };
    readonly "galx.firstFrameTimeout": {
        readonly zh: "书架读取超时：本地存储没有响应";
        readonly en: "Shelf listing timed out: local storage did not respond";
    };
    readonly "galx.recent": {
        readonly zh: "继续读";
        readonly en: "Continue";
    };
    readonly "galx.localOnly": {
        readonly zh: "只在本机";
        readonly en: "Only on this device";
    };
    readonly "galx.badgeLocalOnly": {
        readonly zh: "只在本机（还没传到云端；⋯ →「处理…」可传上去）";
        readonly en: "Only on this device (not in the cloud yet; use ⋯ → Resolve… to upload)";
    };
    readonly "galx.badgeFloat": {
        readonly zh: "只在本机（从没传过；现在离线或未登录，登录后会问要不要传）";
        readonly en: "Only on this device (never uploaded; offline or signed out now — you will be asked after sign-in)";
    };
    readonly "cloud.account": {
        readonly zh: "云端：{who}";
        readonly en: "Cloud: {who}";
    };
    readonly "cloud.accountOffline": {
        readonly zh: "云端：{who}（离线）";
        readonly en: "Cloud: {who} (offline)";
    };
    readonly "cloud.notConnected": {
        readonly zh: "未连接 OneDrive";
        readonly en: "Not connected to OneDrive";
    };
    readonly "cloud.connect": {
        readonly zh: "连接 OneDrive";
        readonly en: "Connect OneDrive";
    };
    readonly "cloud.disconnect": {
        readonly zh: "断开";
        readonly en: "Disconnect";
    };
    readonly "cloud.refresh": {
        readonly zh: "刷新云端";
        readonly en: "Refresh cloud";
    };
    readonly "cloud.titleIn": {
        readonly zh: "云端：{who}（点开账号菜单）";
        readonly en: "Cloud: {who} (tap for account menu)";
    };
    readonly "cloud.titleOffline": {
        readonly zh: "云端：{who}（离线）";
        readonly en: "Cloud: {who} (offline)";
    };
    readonly "cloud.titleOut": {
        readonly zh: "未连接 OneDrive（点击连接）";
        readonly en: "Not connected (tap to connect)";
    };
    readonly "auth.readyTitle": {
        readonly zh: "去登录？";
        readonly en: "Sign in?";
    };
    readonly "auth.readyMsg": {
        readonly zh: "会跳到微软登录页，登录后回到这里。";
        readonly en: "You will be taken to the Microsoft sign-in page and brought back here.";
    };
    readonly "auth.go": {
        readonly zh: "去登录";
        readonly en: "Sign in";
    };
    readonly "auth.later": {
        readonly zh: "暂不";
        readonly en: "Not now";
    };
    readonly "auth.redirecting": {
        readonly zh: "正在跳转登录…";
        readonly en: "Redirecting to sign-in…";
    };
    readonly "auth.signInFailed": {
        readonly zh: "登录失败：{e}";
        readonly en: "Sign-in failed: {e}";
    };
    readonly "auth.signOutTitle": {
        readonly zh: "断开 OneDrive？";
        readonly en: "Disconnect OneDrive?";
    };
    readonly "auth.signOutMsg": {
        readonly zh: "只清本 app 的登录，书的本机副本保留。";
        readonly en: "Only this app’s sign-in is cleared; local copies of books stay.";
    };
    readonly "auth.signedOut": {
        readonly zh: "已断开";
        readonly en: "Disconnected";
    };
    readonly "auth.flushFailed": {
        readonly zh: "落盘失败，没有跳转登录";
        readonly en: "Could not save first — not navigating";
    };
    readonly "auth.signedIn": {
        readonly zh: "已登录";
        readonly en: "Signed in";
    };
    readonly "rd.prev": {
        readonly zh: "‹ 上一章";
        readonly en: "‹ Prev";
    };
    readonly "rd.next": {
        readonly zh: "下一章 ›";
        readonly en: "Next ›";
    };
    readonly "rd.chapterN": {
        readonly zh: "第 {n} 章";
        readonly en: "Chapter {n}";
    };
    readonly "rd.head": {
        readonly zh: "（开头）";
        readonly en: "(Beginning)";
    };
    readonly "rd.whole": {
        readonly zh: "全文";
        readonly en: "Full text";
    };
    readonly "rd.progress": {
        readonly zh: "{i} / {n}";
        readonly en: "{i} / {n}";
    };
    readonly "rd.updated": {
        readonly zh: "这本书有更新：+{n} 章";
        readonly en: "This book was updated: +{n} chapters";
    };
    readonly "rd.updatedCurrent": {
        readonly zh: "本章有更新";
        readonly en: "This chapter was updated";
    };
    readonly "rd.updatedPlain": {
        readonly zh: "这本书有更新";
        readonly en: "This book was updated";
    };
    readonly "rd.reload": {
        readonly zh: "刷新";
        readonly en: "Reload";
    };
    readonly "rd.opening": {
        readonly zh: "打开中…";
        readonly en: "Opening…";
    };
    readonly "rd.downloading": {
        readonly zh: "下载中 {pct}%";
        readonly en: "Downloading {pct}%";
    };
    readonly "rd.downloadingUnknown": {
        readonly zh: "下载中…";
        readonly en: "Downloading…";
    };
    readonly "rd.unavailable": {
        readonly zh: "本机没有这本书，云端也够不着。";
        readonly en: "Not on this device, and the cloud is unreachable.";
    };
    readonly "rd.bigTitle": {
        readonly zh: "这本书很大";
        readonly en: "Big book";
    };
    readonly "rd.bigMsg": {
        readonly zh: "「{name}」有 {size}，手机上可能开不动。仍要打开？";
        readonly en: "“{name}” is {size}; it may not open on a phone. Open anyway?";
    };
    readonly "rd.bigOpen": {
        readonly zh: "仍要打开";
        readonly en: "Open anyway";
    };
    readonly "rd.badTxt": {
        readonly zh: "读不出这个文件的文字。";
        readonly en: "Could not read this file as text.";
    };
    readonly "rd.chaptersTitle": {
        readonly zh: "目录 · {n} 章";
        readonly en: "Chapters · {n}";
    };
    readonly "rd.chaptersSearchPh": {
        readonly zh: "搜章名";
        readonly en: "Search chapters";
    };
    readonly "rd.chaptersLevels": {
        readonly zh: "展开到";
        readonly en: "Show";
    };
    readonly "rd.chaptersLevelN": {
        readonly zh: "{n} 级";
        readonly en: "{n} level(s)";
    };
    readonly "rd.chaptersLevelAll": {
        readonly zh: "全部";
        readonly en: "All";
    };
    readonly "rd.chaptersExpand": {
        readonly zh: "展开这一组";
        readonly en: "Expand this group";
    };
    readonly "rd.chaptersCollapse": {
        readonly zh: "收起这一组";
        readonly en: "Collapse this group";
    };
    readonly "rd.chaptersEmpty": {
        readonly zh: "没有匹配的章";
        readonly en: "No matching chapter";
    };
    readonly "rd.chaptersLocate": {
        readonly zh: "当前章";
        readonly en: "Current";
    };
    readonly "rd.statusOpening": {
        readonly zh: "正在打开「{name}」";
        readonly en: "Opening “{name}”";
    };
    readonly "st.synced": {
        readonly zh: "已同步";
        readonly en: "Synced";
    };
    readonly "st.offline": {
        readonly zh: "离线";
        readonly en: "Offline";
    };
    readonly "st.online": {
        readonly zh: "已联网";
        readonly en: "Online";
    };
    readonly "st.upToDate": {
        readonly zh: "已是最新";
        readonly en: "Up to date";
    };
    readonly "st.refreshed": {
        readonly zh: "已更新到云端最新版";
        readonly en: "Updated to the latest cloud version";
    };
    readonly "st.syncing": {
        readonly zh: "同步中…";
        readonly en: "Syncing…";
    };
    readonly "st.uploading": {
        readonly zh: "上传中…";
        readonly en: "Uploading…";
    };
    readonly "st.uploaded": {
        readonly zh: "已上传：{name}";
        readonly en: "Uploaded: {name}";
    };
    readonly "st.uploadedLocal": {
        readonly zh: "已存到本机：{name}（未登录，联网登录后再推）";
        readonly en: "Saved locally: {name} (will upload once signed in)";
    };
    readonly "st.uploadFail": {
        readonly zh: "上传失败：{e}";
        readonly en: "Upload failed: {e}";
    };
    readonly "st.notTxt": {
        readonly zh: "跳过 {name}：不是 txt";
        readonly en: "Skipped {name}: not a .txt";
    };
    readonly "st.keptOffline": {
        readonly zh: "已留离线：{name}";
        readonly en: "Kept offline: {name}";
    };
    readonly "st.keepOfflineFail": {
        readonly zh: "留离线失败：{e}";
        readonly en: "Keep offline failed: {e}";
    };
    readonly "st.offloaded": {
        readonly zh: "已移除本机副本：{name}";
        readonly en: "Removed local copy: {name}";
    };
    readonly "st.renamed": {
        readonly zh: "已改名：{name}";
        readonly en: "Renamed: {name}";
    };
    readonly "st.renameFail": {
        readonly zh: "改名失败：{e}";
        readonly en: "Rename failed: {e}";
    };
    readonly "st.renameOldKept": {
        readonly zh: "已按新名字另存，但云端旧名那份还在（列表里会有两份）";
        readonly en: "Saved under the new name, but the old copy is still in the cloud (you will see both)";
    };
    readonly "st.renameOldKeptByUser": {
        readonly zh: "已按新名字另存；照你的意思，旧名那份云端留着（列表里会有两份）";
        readonly en: "Saved under the new name; as you chose, the old copy stays in the cloud (you will see both)";
    };
    readonly "st.renameCancelled": {
        readonly zh: "这次没动，名字还是原来的";
        readonly en: "Nothing changed; the name stays as it was";
    };
    readonly "st.renameTaken": {
        readonly zh: "{loc}已有同名";
        readonly en: "Name already used in {loc}";
    };
    readonly "st.locLocal": {
        readonly zh: "本机";
        readonly en: "local";
    };
    readonly "st.locCloud": {
        readonly zh: "云端";
        readonly en: "cloud";
    };
    readonly "st.forceUpdated": {
        readonly zh: "已清缓存重启 · {v}";
        readonly en: "Cache cleared and restarted · {v}";
    };
    readonly "st.updateChecking": {
        readonly zh: "正在检查更新…";
        readonly en: "Checking for updates…";
    };
    readonly "st.updateFound": {
        readonly zh: "有新版本，点「刷新」应用";
        readonly en: "Update found — tap Reload to apply";
    };
    readonly "st.updateLatest": {
        readonly zh: "已是最新 · {v}";
        readonly en: "Up to date · {v}";
    };
    readonly "st.updateUnavailable": {
        readonly zh: "此环境无法检查更新 · {v}";
        readonly en: "Update check unavailable here · {v}";
    };
    readonly "st.syncPushing": {
        readonly zh: "正在推送到云端…";
        readonly en: "Pushing to cloud…";
    };
    readonly "st.fileRenaming": {
        readonly zh: "正在改名…";
        readonly en: "Renaming…";
    };
    readonly "st.fileUploading": {
        readonly zh: "正在上传…";
        readonly en: "Uploading…";
    };
    readonly "st.filePulling": {
        readonly zh: "正在拉取云端新版…";
        readonly en: "Pulling latest from cloud…";
    };
    readonly "st.cloudChecking": {
        readonly zh: "正在检查云端…";
        readonly en: "Checking cloud…";
    };
    readonly "st.fileDeleting": {
        readonly zh: "正在删除…";
        readonly en: "Deleting…";
    };
    readonly "st.trashRestoring": {
        readonly zh: "正在恢复…";
        readonly en: "Restoring…";
    };
    readonly "st.trashPurging": {
        readonly zh: "正在永久删除…";
        readonly en: "Deleting forever…";
    };
    readonly "st.trashEmptyTrash": {
        readonly zh: "正在清空回收站…";
        readonly en: "Emptying trash…";
    };
    readonly "st.trashEmptyBackups": {
        readonly zh: "正在清空备份箱…";
        readonly en: "Emptying backups…";
    };
    readonly "st.fileEncrypting": {
        readonly zh: "正在加密…";
        readonly en: "Encrypting…";
    };
    readonly "st.fileDecrypting": {
        readonly zh: "正在解密…";
        readonly en: "Decrypting…";
    };
    readonly "st.fileRekeying": {
        readonly zh: "正在换密码…";
        readonly en: "Changing password…";
    };
    readonly "st.fileReuploading": {
        readonly zh: "正在重新上传…";
        readonly en: "Re-uploading…";
    };
    readonly "st.folderCreating": {
        readonly zh: "正在新建文件夹…";
        readonly en: "Creating folder…";
    };
    readonly "st.folderDeleting": {
        readonly zh: "正在删除文件夹…";
        readonly en: "Deleting folder…";
    };
    readonly "cf.title": {
        readonly zh: "云端和本机不一致";
        readonly en: "Cloud and local differ";
    };
    readonly "cf.bodyOpen": {
        readonly zh: "「{name}」本机有未上传的改动。";
        readonly en: "“{name}” has local changes not uploaded yet.";
    };
    readonly "cf.bodyPush": {
        readonly zh: "「{name}」在云端和本机各有一版。";
        readonly en: "“{name}” has a different version in the cloud and on this device.";
    };
    readonly "cf.noteKeptSafe": {
        readonly zh: "被替换的那份会进备份箱，不会丢。";
        readonly en: "The replaced copy goes to the backup box; nothing is lost.";
    };
    readonly "cf.openLocal": {
        readonly zh: "先开本机这份";
        readonly en: "Open local for now";
    };
    readonly "cf.cloudWins": {
        readonly zh: "云端覆盖本地";
        readonly en: "Cloud overwrites local";
    };
    readonly "cf.localWins": {
        readonly zh: "本地覆盖云端";
        readonly en: "Local overwrites cloud";
    };
    readonly "cf.cloudGoneTitle": {
        readonly zh: "云端没有这份";
        readonly en: "Not in the cloud";
    };
    readonly "cf.bodyAbsent": {
        readonly zh: "「{name}」在云端已经不在了（别的设备删了，或移进了回收站），本机还有一份。云端覆盖本地 = 跟着云端，本机这份移到回收站；本地覆盖云端 = 把本机的传回去。";
        readonly en: "“{name}” is no longer in the cloud (deleted or trashed on another device); this device still has a copy. Cloud overwrites local = follow the cloud, this copy goes to the trash; Local overwrites cloud = upload this copy again.";
    };
    readonly "cf.bodyNever": {
        readonly zh: "「{name}」从没传到云端过，只在本机。本地覆盖云端 = 第一次上传；云端覆盖本地 = 云端没有这份，本机这份移到回收站。";
        readonly en: "“{name}” has never been uploaded; it only exists on this device. Local overwrites cloud = upload it for the first time; Cloud overwrites local = the cloud has none, so this copy goes to the trash.";
    };
    readonly "cf.bodyUnchanged": {
        readonly zh: "「{name}」云端还是上次同步的那一版，本机有改动没上传。";
        readonly en: "“{name}” in the cloud is still the last synced version; this device has changes not uploaded yet.";
    };
    readonly "cf.renameOldTitle": {
        readonly zh: "「{name}」云端那份和这台的对不上";
        readonly en: "The cloud copy of “{name}” doesn't match this device";
    };
    readonly "cf.renameOldDiverged": {
        readonly zh: "云端的「{old}」被别的设备改过、这台的改动还没传上去。新名字「{next}」会传上去；云端那份旧的要搬进回收站（能恢复），还是留着（两份都在）？取消 = 不改名，什么都不动。";
        readonly en: "“{old}” in the cloud was changed by another device, and this device's changes aren't uploaded yet. “{next}” will be uploaded; should the old cloud copy move to the trash (recoverable) or stay (both remain)? Cancel = no rename, nothing changes.";
    };
    readonly "cf.renameOldUnknown": {
        readonly zh: "这台不知道自己这份是从云端哪一版改出来的。新名字「{next}」会传上去；云端那份旧的「{old}」要搬进回收站（能恢复），还是留着（两份都在）？取消 = 不改名，什么都不动。";
        readonly en: "This device doesn't know which cloud version its copy came from. “{next}” will be uploaded; should the old cloud copy “{old}” move to the trash (recoverable) or stay (both remain)? Cancel = no rename, nothing changes.";
    };
    readonly "cf.renameOldTrash": {
        readonly zh: "搬走旧的（进回收站）";
        readonly en: "Move the old one to trash";
    };
    readonly "cf.renameOldKeep": {
        readonly zh: "留着旧的";
        readonly en: "Keep the old one";
    };
    readonly "offline.bar": {
        readonly zh: "离线 · 还有 {n} 份没传上去";
        readonly en: "Offline · {n} not uploaded yet";
    };
    readonly "offline.barZero": {
        readonly zh: "离线";
        readonly en: "Offline";
    };
    readonly "offline.barExpired": {
        readonly zh: "离线 · 登录过期了 · 重新登录";
        readonly en: "Offline · sign-in expired · Sign in again";
    };
    readonly "offline.barSyncing": {
        readonly zh: "已连上网盘，正在同步…";
        readonly en: "Connected to OneDrive, syncing…";
    };
    readonly "offline.reconnect": {
        readonly zh: "重新连接";
        readonly en: "Reconnect";
    };
    readonly "cf.checkingCloud": {
        readonly zh: "正在检查云端…";
        readonly en: "Checking cloud…";
    };
    readonly "cf.skipToOffline": {
        readonly zh: "跳过，先读本机";
        readonly en: "Skip, read local";
    };
    readonly "replay.collision": {
        readonly zh: "「{name}」云端已有同名，没有覆盖";
        readonly en: "“{name}” already exists in the cloud; not overwritten";
    };
    readonly "replay.done": {
        readonly zh: "已补推 {done}/{total} 本";
        readonly en: "Uploaded {done}/{total}";
    };
    readonly "replay.progress": {
        readonly zh: "正在补推 {done}/{total}…";
        readonly en: "Uploading {done}/{total}…";
    };
    readonly "replay.askTitle": {
        readonly zh: "同步离线时上传的书？";
        readonly en: "Upload books added offline?";
    };
    readonly "replay.askMsg": {
        readonly zh: "有 {n} 本是离线时存到本机的，现在推到云端？";
        readonly en: "{n} book(s) were saved locally while offline. Push them to the cloud now?";
    };
    readonly "fmt.newerMinor": {
        readonly zh: "有阅读记录是更新版本的 app 写的：这版没有的内容保存时不会丢，只是看不到。";
        readonly en: "Some reading records were written by a newer version of the app: what this version does not know is kept on save, just not shown.";
    };
    readonly "fmt.tooNew": {
        readonly zh: "有书的阅读记录是更新版本的 app 写的，这版不认、也不会改它（更新 app 后照常）。";
        readonly en: "Some reading records were written by a newer app version; this version will neither read nor overwrite them (update the app to use them).";
    };
    readonly "pushAll.askTitle": {
        readonly zh: "有书没同步好";
        readonly en: "Books not in sync";
    };
    readonly "pushAll.askMsg": {
        readonly zh: "有 {n} 本书没同步好（拖进来时没登录或没网，或改了还没传上去）。到书架上逐本「处理…」，每一本都会问你用云端的还是这台的。";
        readonly en: "{n} book(s) are not in sync (added while signed out or offline, or edited and not uploaded). Resolve them one by one on the shelf; each one asks you which side to keep.";
    };
    readonly "pushAll.ok": {
        readonly zh: "去处理";
        readonly en: "Resolve them";
    };
    readonly "pushAll.later": {
        readonly zh: "先不传";
        readonly en: "Not now";
    };
    readonly "pushAll.done": {
        readonly zh: "已传到云端：{n} 本";
        readonly en: "Uploaded {n} book(s)";
    };
    readonly "pushAll.failed": {
        readonly zh: "{n} 本没传上去（云端有同名或网络问题），在书架里点「处理…」";
        readonly en: "{n} book(s) not uploaded (name taken in the cloud, or network); use “Resolve…” on the shelf";
    };
    readonly "settings.title": {
        readonly zh: "设置";
        readonly en: "Settings";
    };
    readonly "settings.reading": {
        readonly zh: "阅读";
        readonly en: "Reading";
    };
    readonly "settings.look": {
        readonly zh: "界面";
        readonly en: "Appearance";
    };
    readonly "settings.readAloud": {
        readonly zh: "朗读";
        readonly en: "Read aloud";
    };
    readonly "ra.title": {
        readonly zh: "朗读";
        readonly en: "Read aloud";
    };
    readonly "ra.intro": {
        readonly zh: "朗读是可选的：下载一个音色、朗读模式不是「关」，顶栏才会出现喇叭钮。开书后点喇叭进入朗读。逐句（学语言用）：轻点一句，只念这一句。连续：轻点一句，从这一句一路往下念，念的时候点别的句子就跳过去。退出后正文和平时一样。声音在这台设备上合成，文字不离开设备。";
        readonly en: "Read-aloud is optional: the speaker button appears in the top bar only when a voice is downloaded and the mode is not Off. Open a book and tap the speaker. Sentence (for language learning): tap a sentence to hear just that one. Continuous: tap a sentence to read on from there; tap another one while it is reading to jump. Leave and the page is as usual. Speech is synthesised on this device; your text never leaves it.";
    };
    readonly "ra.mode": {
        readonly zh: "朗读模式";
        readonly en: "Read-aloud mode";
    };
    readonly "ra.whole": {
        readonly zh: "整句合成";
        readonly en: "Whole-sentence synthesis";
    };
    readonly "ra.wholeOn": {
        readonly zh: "开";
        readonly en: "On";
    };
    readonly "ra.wholeOff": {
        readonly zh: "关";
        readonly en: "Off";
    };
    readonly "ra.wholeHint": {
        readonly zh: "开：一句话里的几个小句一次交给模型念，逗号处让它自己收一下再补够停顿，听着更连贯。关：在每个逗号处切开、一段一段分别念（以前的做法）。只在换语言和句与句之间切开。";
        readonly en: "On: the clauses of a sentence go to the voice in one pass; at each comma it pauses on its own and the pause is padded to length, so it flows better. Off: each clause is read on its own and joined with silence (the old way). Only a change of language and the end of a sentence still cut.";
    };
    readonly "ra.local": {
        readonly zh: "本地模型（测试）";
        readonly en: "Local model (testing)";
    };
    readonly "ra.localNone": {
        readonly zh: "没有";
        readonly en: "None";
    };
    readonly "ra.localPick": {
        readonly zh: "选择文件…";
        readonly en: "Choose files…";
    };
    readonly "ra.localRemove": {
        readonly zh: "移除";
        readonly en: "Remove";
    };
    readonly "ra.localHint": {
        readonly zh: "把 .onnx 模型（可以连同它的 .json 配置）拖到页面上，或点「选择文件…」：用它代替当前音色的模型来念，词典和引擎还用音色自己的。只在这次打开有效，文件不上传、不保存。配置的音素表要和音色的一样，不一样就不用它。";
        readonly en: "Drop an .onnx model (optionally with its .json config) onto the page, or choose the files: it replaces the current voice's model; the dictionaries and the engine stay the voice's own. Only for this session; the files are not uploaded or kept. The config's phoneme table must match the voice's, otherwise it is not used.";
    };
    readonly "ra.localSet": {
        readonly zh: "已换成本地模型：{name}（只在这次打开有效）";
        readonly en: "Using the local model: {name} (this session only)";
    };
    readonly "ra.localRemoved": {
        readonly zh: "已换回音色自己的模型";
        readonly en: "Back to the voice's own model";
    };
    readonly "ra.localNeedOnnx": {
        readonly zh: "需要一个 .onnx 模型文件";
        readonly en: "An .onnx model file is needed";
    };
    readonly "ra.localMismatch": {
        readonly zh: "本地模型的配置和当前音色的音素表对不上，没有用它";
        readonly en: "The local model's config does not match this voice's phoneme table; it was not used";
    };
    readonly "ra.localFailed": {
        readonly zh: "本地模型装不上：{msg}";
        readonly en: "The local model could not be loaded: {msg}";
    };
    readonly "ra.localBadge": {
        readonly zh: "本地模型";
        readonly en: "Local model";
    };
    readonly "ra.preset": {
        readonly zh: "预设";
        readonly en: "Preset";
    };
    readonly "ra.presetHint": {
        readonly zh: "预设（这个模型认的时候才有）：空着 = 模型的默认；敲一个整数，十进制或 0x 开头的十六进制，可以是负数，回车生效；两边的箭头加一减一。怎么解释由模型决定。只在这次打开有效。";
        readonly en: "Preset (only for models that read one): empty = the model's default; type an integer, decimal or 0x hex, may be negative, Enter applies it; the arrows step by one. The model decides what it means. This session only.";
    };
    readonly "ra.presetDefault": {
        readonly zh: "默认";
        readonly en: "default";
    };
    readonly "ra.presetUp": {
        readonly zh: "预设加一";
        readonly en: "Preset +1";
    };
    readonly "ra.presetDown": {
        readonly zh: "预设减一";
        readonly en: "Preset −1";
    };
    readonly "ra.presetInvalid": {
        readonly zh: "预设要是一个整数（十进制或 0x 开头）";
        readonly en: "The preset must be an integer (decimal or 0x hex)";
    };
    readonly "ra.modeOff": {
        readonly zh: "关";
        readonly en: "Off";
    };
    readonly "ra.modeContinuous": {
        readonly zh: "连续";
        readonly en: "Continuous";
    };
    readonly "ra.modeSentence": {
        readonly zh: "逐句";
        readonly en: "Sentence";
    };
    readonly "ra.play": {
        readonly zh: "播放";
        readonly en: "Play";
    };
    readonly "ra.pause": {
        readonly zh: "暂停";
        readonly en: "Pause";
    };
    readonly "ra.prev": {
        readonly zh: "上一句";
        readonly en: "Previous sentence";
    };
    readonly "ra.next": {
        readonly zh: "下一句";
        readonly en: "Next sentence";
    };
    readonly "ra.close": {
        readonly zh: "退出朗读";
        readonly en: "Leave read-aloud";
    };
    readonly "ra.loadingVoice": {
        readonly zh: "正在准备语音…";
        readonly en: "Preparing voice…";
    };
    readonly "ra.synth": {
        readonly zh: "合成中…";
        readonly en: "Synthesising…";
    };
    readonly "ra.error": {
        readonly zh: "朗读出错了（详情在诊断日志里）";
        readonly en: "Read-aloud failed (details in the diagnostic log)";
    };
    readonly "ra.langUnsupported": {
        readonly zh: "这一章用到{langs}，这个音色不会念";
        readonly en: "This chapter uses {langs}, which this voice cannot read";
    };
    readonly "ra.langNotDownloaded": {
        readonly zh: "这一章用到{langs}，这部分语音包不在这台设备上，去设置里补下";
        readonly en: "This chapter uses {langs}; that part of the voice is not on this device — get it in Settings";
    };
    readonly "ra.noPacks": {
        readonly zh: "这一版还没有随附音色";
        readonly en: "No voice ships with this version yet";
    };
    readonly "ra.needPack": {
        readonly zh: "先下载语音包";
        readonly en: "Download the voice first";
    };
    readonly "ra.voice": {
        readonly zh: "音色";
        readonly en: "Voice";
    };
    readonly "ra.speaker": {
        readonly zh: "说话人";
        readonly en: "Speaker";
    };
    readonly "ra.lang.ja": {
        readonly zh: "日语";
        readonly en: "Japanese";
    };
    readonly "ra.lang.en": {
        readonly zh: "英语";
        readonly en: "English";
    };
    readonly "ra.lang.zh": {
        readonly zh: "中文";
        readonly en: "Chinese";
    };
    readonly "ra.none": {
        readonly zh: "无";
        readonly en: "none";
    };
    readonly "ra.partial": {
        readonly zh: "已下载：{langs}";
        readonly en: "Downloaded: {langs}";
    };
    readonly "ra.packPartial": {
        readonly zh: "还没下全，现在能念：{langs}";
        readonly en: "Not complete yet; can read: {langs}";
    };
    readonly "ra.importNoMatch": {
        readonly zh: "选的文件里没有这个音色的语音包分片";
        readonly en: "None of the chosen files belongs to this voice";
    };
    readonly "ra.termsSummary": {
        readonly zh: "{name} · 音源署名与使用条款";
        readonly en: "{name} · voice credit & terms of use";
    };
    readonly "ra.creditLead": {
        readonly zh: "音源署名与使用条款（原文，使用这个音色即受其约束）：";
        readonly en: "Voice credit and terms of use (original text; using this voice means accepting them):";
    };
    readonly "ra.voiceNote.tsukuyomi-chan-zhen": {
        readonly zh: "つくよみちゃん 的衍生模型：日语是她的训练语言，和原版一样；中文、英文改读另一个多说话人模型的语言向量，节奏和发音更像母语一些，仍带口音。";
        readonly en: "A derivative of Tsukuyomi-chan: Japanese is her trained language, same as the original; Chinese and English read the language vectors of another, multi-speaker model, so their rhythm and pronunciation are closer to native, still with an accent.";
    };
    readonly "ra.speed": {
        readonly zh: "语速";
        readonly en: "Speed";
    };
    readonly "ra.source": {
        readonly zh: "语音包来源";
        readonly en: "Voice pack source";
    };
    readonly "ra.sourceHint": {
        readonly zh: "留空 = 默认来源。可以填任何镜像的网址，也可以用「从本机文件导入」：语音包到手后逐片校验，对不上就拒收。";
        readonly en: "Empty = default source. Any mirror URL works, or use “Import from files”: every chunk is verified and rejected if it does not match.";
    };
    readonly "ra.download": {
        readonly zh: "下载";
        readonly en: "Download";
    };
    readonly "ra.import": {
        readonly zh: "从本机文件导入…";
        readonly en: "Import from files…";
    };
    readonly "ra.importOnly": {
        readonly zh: "这个音色只能从本机文件导入（数据集许可证不许再分发，app 不提供下载）：选它的 chunk-000 文件即可。";
        readonly en: "Import-only voice (its dataset license forbids redistribution, so the app offers no download): pick its chunk-000 file.";
    };
    readonly "ra.voiceNote.piper-xiao-ya": {
        readonly zh: "rhasspy Piper 的中文单说话人音色，跑在 sherpa-onnx 引擎上（15 MB，装这个音色时才取）。只会中文。";
        readonly en: "rhasspy Piper’s single-speaker Chinese voice on the sherpa-onnx engine (15 MB, fetched when this voice is loaded). Chinese only.";
    };
    readonly "ra.delete": {
        readonly zh: "删除";
        readonly en: "Delete";
    };
    readonly "ra.deleteTitle": {
        readonly zh: "删除语音包？";
        readonly en: "Delete voice?";
    };
    readonly "ra.retired": {
        readonly zh: "旧版音色还占着 {size}（这台设备以前下过、现在的音色已经换成新版，用不到了）";
        readonly en: "Old voice versions still take {size} (downloaded earlier on this device; the current voice uses a newer version)";
    };
    readonly "ra.retiredClean": {
        readonly zh: "清理旧版音色";
        readonly en: "Remove old versions";
    };
    readonly "ra.retiredSizeUnknown": {
        readonly zh: "一些空间（大小读不出来）";
        readonly en: "some space (size unknown)";
    };
    readonly "ra.retiredBusy": {
        readonly zh: "正在清理…";
        readonly en: "Removing…";
    };
    readonly "ra.retiredTitle": {
        readonly zh: "清理旧版音色？";
        readonly en: "Remove old voice versions?";
    };
    readonly "ra.retiredMsg": {
        readonly zh: "删掉这台设备上 {size} 的旧版音色。现在的音色和它要用的运行时、词典都不动。";
        readonly en: "Removes {size} of old voice versions from this device. The current voice and the runtime / dictionaries it uses are not touched.";
    };
    readonly "ra.retiredDone": {
        readonly zh: "已清理旧版音色（{size}）";
        readonly en: "Removed old voice versions ({size})";
    };
    readonly "ra.deleteMsg": {
        readonly zh: "「{name}」会从这台设备上删掉，以后要用得重新下载。";
        readonly en: "“{name}” will be removed from this device; you will need to download it again to use it.";
    };
    readonly "ra.ready": {
        readonly zh: "已下载";
        readonly en: "Downloaded";
    };
    readonly "ra.notDownloaded": {
        readonly zh: "未下载";
        readonly en: "Not downloaded";
    };
    readonly "ra.starting": {
        readonly zh: "开始…";
        readonly en: "Starting…";
    };
    readonly "ra.progress": {
        readonly zh: "{done} / {total}";
        readonly en: "{done} / {total}";
    };
    readonly "ra.packReady": {
        readonly zh: "语音包就绪";
        readonly en: "Voice pack ready";
    };
    readonly "ra.packFailed": {
        readonly zh: "语音包没装上：{msg}";
        readonly en: "Voice pack failed: {msg}";
    };
    readonly "settings.fontCredit": {
        readonly zh: "正文黑体：思源黑体（Noto Sans SC）© Adobe，SIL 开源字体许可 1.1，随 app 附许可证全文（vendor/fonts/OFL.txt）。";
        readonly en: "Body sans: Noto Sans SC (Source Han Sans) © Adobe, under the SIL Open Font License 1.1; the full license ships with the app (vendor/fonts/OFL.txt).";
    };
    readonly "settings.fontSize": {
        readonly zh: "字号";
        readonly en: "Font size";
    };
    readonly "settings.lineHeight": {
        readonly zh: "行高";
        readonly en: "Line height";
    };
    readonly "settings.font": {
        readonly zh: "字体";
        readonly en: "Font";
    };
    readonly "settings.fontSans": {
        readonly zh: "黑体";
        readonly en: "Sans";
    };
    readonly "settings.fontSerif": {
        readonly zh: "宋体";
        readonly en: "Serif";
    };
    readonly "settings.fontPixel": {
        readonly zh: "像素（内测）";
        readonly en: "Pixel (beta)";
    };
    readonly "settings.pixelFontNote": {
        readonly zh: "像素字体是 TinyChinese 内测版：5×7 的汉字，还没画完，缺的字显示成方框；以后会更新，也可能拿掉。字号按整数倍放大，屏幕上的每个点都是清楚的方块。西文字宽：3 宽 = 字母数字占 4 列，液晶主题下整面都是点；5 宽 = 和汉字一样占 6 列，液晶主题下每个字一格。";
        readonly en: "The pixel font is a TinyChinese beta: 5×7 Chinese glyphs, not finished yet, so missing characters show as boxes. It may change or be removed later. Sizes are whole-number multiples, so every dot on screen is a crisp square. Latin width: 3 wide = letters and digits take 4 columns, and the LCD theme shows dots everywhere; 5 wide = 6 columns like Chinese characters, and the LCD theme shows one cell per character.";
    };
    readonly "settings.pixelScale": {
        readonly zh: "字号（倍数）";
        readonly en: "Size (multiple)";
    };
    readonly "settings.pixelScaleValue": {
        readonly zh: "×{n}";
        readonly en: "×{n}";
    };
    readonly "settings.pixelGap": {
        readonly zh: "行距（像素）";
        readonly en: "Line gap (pixels)";
    };
    readonly "settings.pixelWidth": {
        readonly zh: "西文字宽";
        readonly en: "Latin width";
    };
    readonly "settings.pixelWidth3": {
        readonly zh: "3 宽（窄）";
        readonly en: "3 wide (narrow)";
    };
    readonly "settings.pixelWidth5": {
        readonly zh: "5 宽（等宽）";
        readonly en: "5 wide (monospace)";
    };
    readonly "settings.pager": {
        readonly zh: "BP 机模式";
        readonly en: "Pager mode";
    };
    readonly "settings.pagerOff": {
        readonly zh: "关";
        readonly en: "Off";
    };
    readonly "settings.pager2": {
        readonly zh: "2 行";
        readonly en: "2 lines";
    };
    readonly "settings.pager3": {
        readonly zh: "3 行";
        readonly en: "3 lines";
    };
    readonly "settings.pager4": {
        readonly zh: "4 行";
        readonly en: "4 lines";
    };
    readonly "settings.pixelFontCredit": {
        readonly zh: "像素字体：TinyChinese 内测版，汉字由作者自己画；没画的字借 k6x8（© 門真なむ，littlelimit.net，可自由使用、修改、再发布）。";
        readonly en: "Pixel font: TinyChinese beta, Chinese glyphs drawn by the author; others borrowed from k6x8 (© Kadoma Namu, littlelimit.net, free to use, modify and redistribute).";
    };
    readonly "settings.width": {
        readonly zh: "行宽";
        readonly en: "Line width";
    };
    readonly "settings.widthNovel": {
        readonly zh: "窄（轻小说，约 22 字/行）";
        readonly en: "Narrow (light-novel, ~22 chars)";
    };
    readonly "settings.widthClassic": {
        readonly zh: "宽（纸书，约 30 字/行）";
        readonly en: "Wide (paperback, ~30 chars)";
    };
    readonly "settings.shelfLayout": {
        readonly zh: "书架布局";
        readonly en: "Shelf layout";
    };
    readonly "settings.shelfList": {
        readonly zh: "列表（长书名整行）";
        readonly en: "List (full titles)";
    };
    readonly "settings.shelfCards": {
        readonly zh: "卡片";
        readonly en: "Cards";
    };
    readonly "settings.theme": {
        readonly zh: "主题";
        readonly en: "Theme";
    };
    readonly "settings.themeAuto": {
        readonly zh: "跟随系统";
        readonly en: "System";
    };
    readonly "settings.themeDay": {
        readonly zh: "象牙白金（日）";
        readonly en: "Ivory (day)";
    };
    readonly "settings.themeNight": {
        readonly zh: "黑金（夜）";
        readonly en: "Black gold (night)";
    };
    readonly "settings.themeLcd": {
        readonly zh: "液晶";
        readonly en: "LCD";
    };
    readonly "settings.lang": {
        readonly zh: "语言";
        readonly en: "Language";
    };
    readonly "settings.thisBook": {
        readonly zh: "这本书";
        readonly en: "This book";
    };
    readonly "settings.chapterRule": {
        readonly zh: "切章规则";
        readonly en: "Chapter rule";
    };
    readonly "settings.chapterAuto": {
        readonly zh: "自动";
        readonly en: "Auto";
    };
    readonly "settings.chapterCustom": {
        readonly zh: "自定义正则…";
        readonly en: "Custom regex…";
    };
    readonly "settings.chapterCustomTitle": {
        readonly zh: "自定义切章正则";
        readonly en: "Custom chapter regex";
    };
    readonly "settings.chapterCustomMsg": {
        readonly zh: "按行匹配（多行模式）。一个括号 = 标题；两个括号 = 层级 + 标题。";
        readonly en: "Matched per line (multiline). One group = title; two groups = level + title.";
    };
    readonly "settings.chapterBad": {
        readonly zh: "正则不合法：{e}";
        readonly en: "Invalid regex: {e}";
    };
    readonly "settings.chapterCustomPh": {
        readonly zh: "^第.+章$";
        readonly en: "^Chapter .+$";
    };
    readonly "settings.encoding": {
        readonly zh: "编码：{enc}";
        readonly en: "Encoding: {enc}";
    };
    readonly "settings.noBook": {
        readonly zh: "（没有打开的书）";
        readonly en: "(no book open)";
    };
    readonly "settings.app": {
        readonly zh: "应用";
        readonly en: "App";
    };
    readonly "settings.dev": {
        readonly zh: "开发者";
        readonly en: "Developer";
    };
    readonly "settings.factoryReset": {
        readonly zh: "还原出厂设置…";
        readonly en: "Factory reset…";
    };
    readonly "settings.factoryResetHint": {
        readonly zh: "还原出厂设置 = 把这台设备上本 app 的全部数据清成新装：书的本机副本、阅读位置的本机缓存、设置、壳缓存。OneDrive 上的书和记录不动；语音包不动（在「朗读」里逐个删）。两步确认。";
        readonly en: "Factory reset wipes everything this app keeps on this device: local copies of books, cached reading positions, settings, the app shell cache. Books and records in OneDrive are untouched; voice packs are untouched (delete them under Read aloud). Two confirmations.";
    };
    readonly "fr.title": {
        readonly zh: "还原出厂设置";
        readonly en: "Factory reset";
    };
    readonly "fr.introMsg": {
        readonly zh: "这台设备上本 app 的全部数据会被清掉，变成刚安装的样子。OneDrive 上的书和阅读记录不受影响，重新登录就回来。现在没有只在本机的书。";
        readonly en: "All data this app keeps on this device will be wiped, as if freshly installed. Books and reading records in OneDrive are not affected and come back when you sign in again. No book exists only on this device right now.";
    };
    readonly "fr.introMsgUnsynced": {
        readonly zh: "这台设备上本 app 的全部数据会被清掉，变成刚安装的样子。⚠ 有 {n} 本书还没传上去——会一起删掉，不会另存副本。想留的话先取消，去书架点那本书的「处理…」传上去。OneDrive 上的书不受影响。";
        readonly en: "All data this app keeps on this device will be wiped, as if freshly installed. ⚠ {n} book(s) are not uploaded yet — they will be deleted too, with no copy kept. To keep them, cancel and use “Resolve…” on the shelf first. Books in OneDrive are not affected.";
    };
    readonly "fr.continue": {
        readonly zh: "继续";
        readonly en: "Continue";
    };
    readonly "fr.consentPhrase": {
        readonly zh: "还原出厂";
        readonly en: "factory reset";
    };
    readonly "fr.consentPrompt": {
        readonly zh: "输入「{phrase}」确认。";
        readonly en: "Type “{phrase}” to confirm.";
    };
    readonly "fr.mismatch": {
        readonly zh: "输入不一致，什么都没动。";
        readonly en: "Text did not match; nothing was changed.";
    };
    readonly "fr.needOnline": {
        readonly zh: "还原出厂要联网（清掉缓存后需要重新下载 app）。";
        readonly en: "Factory reset needs a network connection (the app is re-downloaded afterwards).";
    };
    readonly "fr.blocked": {
        readonly zh: "有 {n} 个库被别的标签页占着没删掉。关掉本 app 的其他标签页，再做一次。";
        readonly en: "{n} database(s) are held open by another tab and were not deleted. Close the other tabs of this app and run it again.";
    };
    readonly "fr.doneClean": {
        readonly zh: "已还原出厂：删了 {db} 个库、{ls} 个本机键，正在重启…";
        readonly en: "Factory reset done: {db} database(s) and {ls} local key(s) removed; restarting…";
    };
    readonly "fr.residue": {
        readonly zh: "还原出厂做完，但本机还剩 {n} 项没清干净；重启后到「诊断日志」看。";
        readonly en: "Factory reset finished, but {n} item(s) remain on this device; see the diagnostic log after restart.";
    };
    readonly "settings.build": {
        readonly zh: "版本";
        readonly en: "Version";
    };
    readonly "settings.checkUpdate": {
        readonly zh: "检查更新";
        readonly en: "Check for updates";
    };
    readonly "settings.forceUpdate": {
        readonly zh: "清缓存重启";
        readonly en: "Clear cache & restart";
    };
    readonly "settings.diag": {
        readonly zh: "诊断日志";
        readonly en: "Diagnostic log";
    };
    readonly "settings.diagCopy": {
        readonly zh: "复制";
        readonly en: "Copy";
    };
    readonly "settings.diagCopied": {
        readonly zh: "已复制";
        readonly en: "Copied";
    };
    readonly "settings.diagEmpty": {
        readonly zh: "（空）";
        readonly en: "(empty)";
    };
    readonly "settings.storage": {
        readonly zh: "本机已存 {n} 本，{size}";
        readonly en: "{n} books on this device, {size}";
    };
    readonly "chapters.builtin.md": {
        readonly zh: "Markdown 多级 (# / ## / ###)";
        readonly en: "Markdown headings (# / ## / ###)";
    };
    readonly "chapters.builtin.md1": {
        readonly zh: "Markdown 只 #";
        readonly en: "Markdown # only";
    };
    readonly "chapters.builtin.md2": {
        readonly zh: "Markdown 只 ##";
        readonly en: "Markdown ## only";
    };
    readonly "chapters.builtin.md3": {
        readonly zh: "Markdown 只 ###";
        readonly en: "Markdown ### only";
    };
    readonly "chapters.builtin.md4": {
        readonly zh: "Markdown 只 ####";
        readonly en: "Markdown #### only";
    };
    readonly "chapters.builtin.zh-chap": {
        readonly zh: "第N章";
        readonly en: "第N章";
    };
    readonly "chapters.builtin.zh-hui": {
        readonly zh: "第N回";
        readonly en: "第N回";
    };
    readonly "chapters.builtin.zh-jie": {
        readonly zh: "第N节";
        readonly en: "第N节";
    };
    readonly "chapters.builtin.zh-juan": {
        readonly zh: "第N卷";
        readonly en: "第N卷";
    };
    readonly "chapters.builtin.zh-pian": {
        readonly zh: "第N篇";
        readonly en: "第N篇";
    };
    readonly "chapters.builtin.zh-spec": {
        readonly zh: "楔子/序章/番外/后记";
        readonly en: "Prologue/epilogue markers";
    };
    readonly "chapters.builtin.en-chap": {
        readonly zh: "Chapter N";
        readonly en: "Chapter N";
    };
};
