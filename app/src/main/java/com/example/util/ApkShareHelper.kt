package com.example.util

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

object ApkShareHelper {
    suspend fun prepareShareableApk(context: Context): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val sourcePath = context.applicationInfo.sourceDir
            val sourceFile = sourcePath?.let { File(it) }
            require(sourceFile != null && sourceFile.exists() && sourceFile.isFile) {
                "Installed APK file is unavailable on this device. Export the signed APK from AI Studio Settings."
            }
            val apkDir = File(context.cacheDir, "apk").apply { mkdirs() }
            val outFile = File(apkDir, "CRS_Shopping_Centre.apk")
            sourceFile.copyTo(outFile, overwrite = true)
            outFile
        }
    }

    fun launchApkShareSheet(context: Context, apkFile: File, shopName: String): Result<Unit> = runCatching {
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            apkFile
        )
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/vnd.android.package-archive"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "$shopName Android App (Direct APK)")
            putExtra(
                Intent.EXTRA_TEXT,
                "Install $shopName directly on your Android phone (no Play Store required)."
            )
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(shareIntent, "Share $shopName APK").apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
    }
}
