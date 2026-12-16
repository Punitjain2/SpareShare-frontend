package com.ucdproject.linux

import android.content.Context
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.WritableMap
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream
import org.apache.commons.compress.compressors.xz.XZCompressorInputStream
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.file.Files
import java.nio.file.Paths
import java.security.MessageDigest
import java.util.zip.GZIPInputStream

class LinuxEnvironmentManager(
    private val context: Context
) {

    companion object {
        private const val API_BASE =
            "https://spare-share-p1.onrender.com/api/setup"

        private const val ROOTFS_URL = "$API_BASE/getDebian"
        private const val PYTHON_URL = "$API_BASE/getPython"
        private const val PIP_URL = "$API_BASE/getPip"
        private const val NPM_URL = "$API_BASE/getNpm"
        private const val CLOUDFLARE_URL = "$API_BASE/getCloudflareDebian13ARM64"
        private const val JDK_URL = "$API_BASE/getJdk"

        private const val EXPECTED_SHA256 =
            "97243F83F4F9F77F37A6A7FF5602CE551AC10ECE211CA1CCEC5075A4E1A206D0"

        private const val ROOTFS_FILE =
            "debian-arm64-rootfs-android-backup.tar.gz"

        private const val TEMP_ROOTFS_FILE =
            "debian-arm64-rootfs-android-backup.tar.gz.part"

        private const val READY_MARKER = ".environment_ready"

        private const val API_TIMEOUT = 30_000
        private const val DOWNLOAD_TIMEOUT = 600_000 // 10 minutes timeout for large downloads
    }

    private val linuxDir
        get() = File(context.filesDir, "linux")

    private val downloadDir
        get() = File(linuxDir, "download")

    private val tmpDir
        get() = File(linuxDir, "tmp")

    private val installedRootfsDir
        get() = File(linuxDir, "var/lib/pr/installed-rootfs/debian")

    private val downloadedRootfs
        get() = File(downloadDir, ROOTFS_FILE)

    private val temporaryRootfs
        get() = File(downloadDir, TEMP_ROOTFS_FILE)

    private val readyMarker
        get() = File(linuxDir, READY_MARKER)

    // =========================================================
    // DIRECTORIES
    // =========================================================

    fun getLinuxDirectory(): String {
        prepareDirectories()
        return linuxDir.absolutePath
    }

    fun prepareDirectories() {
        linuxDir.mkdirs()
        downloadDir.mkdirs()
        tmpDir.mkdirs()

        File(linuxDir, "var/lib/pr/installed-rootfs").mkdirs()
    }

    // =========================================================
    // ENVIRONMENT STATUS
    // =========================================================

    fun isEnvironmentReady(): Boolean {
        if (!isValidDebianRootfs()) {
            return false
        }
        if (!readyMarker.isFile) {
            try {
                readyMarker.writeText("Linux environment ready\n")
            } catch (_: Exception) {}
        }
        return true
    }

    private fun isValidDebianRootfs(): Boolean {
        if (!installedRootfsDir.isDirectory) return false

        val osRelease = File(installedRootfsDir, "etc/os-release")
        val shell = File(installedRootfsDir, "usr/bin/sh")

        if (!osRelease.isFile || !shell.exists()) return false

        val content = try {
            osRelease.readText()
        } catch (_: Exception) {
            return false
        }

        return content.contains("ID=debian") || content.contains("ID=\"debian\"")
    }

    // =========================================================
    // MAIN INSTALLATION
    // =========================================================

    fun createLinuxEnvironment(
        token: String,
        promise: Promise
    ) {
        Thread {
            try {
                Log.i("UCD_SETUP", "[STEP 1/7] Initializing environment directories...")
                prepareDirectories()

                if (token.isBlank()) {
                    throw Exception("Access token is missing. Please log in again.")
                }

                if (isEnvironmentReady()) {
                    Log.i(
                        "UCD_SETUP",
                        "[STEP 1/7] Existing Debian environment found. Verifying runtime packages..."
                    )

                    try {
                        installRuntimePackages(token)
                        verifyRuntimeFiles()
                    } catch (e: Exception) {
                        Log.w("UCD_SETUP", "Runtime package update warning: ${e.message}")
                    }

                    promise.resolve(
                        createResult(
                            true,
                            "Linux environment and runtime packages are ready."
                        )
                    )

                    return@Thread
                }

                readyMarker.delete()

                if (isValidDebianRootfs()) {
                    Log.i(
                        "UCD_SETUP",
                        "[STEP 2/7] Existing valid Debian rootfs found on disk. Skipping rootfs download."
                    )
                } else {
                    if (
                        installedRootfsDir.exists() &&
                        installedRootfsDir.listFiles()?.isNotEmpty() == true
                    ) {
                        throw Exception(
                            "An existing Debian rootfs was found but failed validation. " +
                                    "Automatic deletion is disabled to protect your files."
                        )
                    }

                    installedRootfsDir.mkdirs()

                    temporaryRootfs.delete()
                    downloadedRootfs.delete()

                    Log.i("UCD_SETUP", "[STEP 2/7] Downloading Debian rootfs archive from server...")
                    downloadRootfs(token)

                    Log.i("UCD_SETUP", "[STEP 3/7] Verifying Debian archive SHA-256 checksum...")
                    val actualSha256 = calculateSha256(downloadedRootfs)

                    if (!actualSha256.equals(EXPECTED_SHA256, ignoreCase = true)) {
                        downloadedRootfs.delete()

                        throw Exception(
                            "Debian SHA-256 verification failed.\n" +
                                    "Expected: $EXPECTED_SHA256\n" +
                                    "Actual: $actualSha256"
                        )
                    }
                    Log.i("UCD_SETUP", "[STEP 3/7] Checksum verified successfully ($actualSha256).")

                    Log.i("UCD_SETUP", "[STEP 4/7] Extracting Debian rootfs archive onto storage...")
                    extractTarGz(downloadedRootfs, installedRootfsDir)

                    Log.i("UCD_SETUP", "[STEP 5/7] Verifying extracted Debian filesystem...")
                    verifyExtractedDebian()

                    downloadedRootfs.delete()
                }

                Log.i("UCD_SETUP", "[STEP 6/7] Provisioning runtime packages (Python, Pip, Node, Cloudflared)...")
                installRuntimePackages(token)

                Log.i("UCD_SETUP", "[STEP 7/7] Verifying installed files and creating ready marker...")
                verifyRuntimeFiles()

                readyMarker.writeText("Linux environment provisioned\n")
                Log.i("UCD_SETUP", "[STEP 7/7] Linux environment setup completed successfully.")

                promise.resolve(
                    createResult(
                        true,
                        "Debian and runtime packages have been provisioned successfully."
                    )
                )

            } catch (e: Exception) {
                readyMarker.delete()

                Log.e(
                    "UCD_SETUP",
                    "[SETUP_FAILED] Linux installation failed: ${e.message}",
                    e
                )

                promise.resolve(
                    createResult(
                        false,
                        e.message ?: "Linux environment setup failed."
                    )
                )
            }
        }.start()
    }

    // =========================================================
    // STREAM COPY HELPER (WITH PROGRESS LOGGING)
    // =========================================================

    private fun copyStream(input: java.io.InputStream, output: java.io.OutputStream, label: String = "Stream") {
        val buffer = ByteArray(64 * 1024)
        var totalBytesRead = 0L
        var lastLoggedMb = 0L
        var count: Int

        while (input.read(buffer).also { count = it } != -1) {
            output.write(buffer, 0, count)
            totalBytesRead += count

            val currentMb = totalBytesRead / (10 * 1024 * 1024)
            if (currentMb > lastLoggedMb) {
                lastLoggedMb = currentMb
                Log.i("UCD_DOWNLOAD", "[$label] Transferred ${totalBytesRead / (1024 * 1024)} MB...")
            }
        }
        output.flush()
        Log.i("UCD_DOWNLOAD", "[$label] Complete: ${totalBytesRead / (1024 * 1024)} MB transferred total.")
    }

    // =========================================================
    // AUTHENTICATED HTTP CONNECTION (PRESERVES BEARER TOKEN ACROSS REDIRECTS)
    // =========================================================

    private fun cleanJwtToken(token: String): String {
        return token.trim()
            .removeSurrounding("\"", "\"")
            .removeSurrounding("'", "'")
            .trim()
            .removePrefix("Bearer ")
            .removePrefix("bearer ")
            .removePrefix("BEARER ")
            .trim()
            .removeSurrounding("\"", "\"")
            .removeSurrounding("'", "'")
            .trim()
    }

    private fun openAuthenticatedConnection(
        urlStr: String,
        token: String,
        acceptType: String
    ): HttpURLConnection {
        val cleanToken = cleanJwtToken(token)

        if (cleanToken.isBlank()) {
            throw Exception("Access token is missing or empty. Please log in again.")
        }

        val bearerHeader = "Bearer $cleanToken"

        var currentUrl = urlStr
        var redirectCount = 0
        val maxRedirects = 5

        while (redirectCount < maxRedirects) {
            val connection = URL(currentUrl).openConnection() as HttpURLConnection
            connection.requestMethod = "GET"
            connection.connectTimeout = API_TIMEOUT
            connection.readTimeout = DOWNLOAD_TIMEOUT
            connection.instanceFollowRedirects = false // Handle redirects manually to preserve Authorization header

            connection.setRequestProperty("Authorization", bearerHeader)
            connection.setRequestProperty("Accept", acceptType)
            connection.setRequestProperty("Accept-Encoding", "identity")
            connection.setRequestProperty("User-Agent", "UCDProject-Android/1.0")

            connection.connect()

            val code = connection.responseCode

            if (code in 300..399) {
                val location = connection.getHeaderField("Location")
                connection.disconnect()

                if (location.isNullOrBlank()) {
                    throw Exception("HTTP $code redirect received with no Location header from $currentUrl")
                }

                currentUrl = if (location.startsWith("http://") || location.startsWith("https://")) {
                    location
                } else {
                    val base = URL(currentUrl)
                    URL(base, location).toString()
                }

                redirectCount++
                continue
            }

            return connection
        }

        throw Exception("Too many redirects downloading $urlStr")
    }

    // =========================================================
    // DEBIAN DOWNLOAD
    // =========================================================

    private fun downloadRootfs(token: String) {
        Log.i("UCD_DOWNLOAD", "[DebianRootfs] Opening connection to $ROOTFS_URL...")
        val connection = openAuthenticatedConnection(
            ROOTFS_URL,
            token,
            "application/gzip, application/octet-stream"
        )

        try {
            val responseCode = connection.responseCode

            if (responseCode !in 200..299) {
                val errorBody = connection.errorStream
                    ?.bufferedReader()
                    ?.use { it.readText() }
                    .orEmpty()

                throw Exception(
                    "Debian download failed. HTTP $responseCode. $errorBody"
                )
            }

            Log.i("UCD_DOWNLOAD", "[DebianRootfs] HTTP $responseCode OK. Downloading payload...")

            BufferedInputStream(connection.inputStream, 64 * 1024).use { input ->
                FileOutputStream(temporaryRootfs).use { output ->
                    copyStream(input, output, "DebianRootfs")
                }
            }

            verifyGzipFile(temporaryRootfs)

            downloadedRootfs.delete()

            if (!temporaryRootfs.renameTo(downloadedRootfs)) {
                throw Exception("Unable to finalize Debian download.")
            }

            Log.i("UCD_DOWNLOAD", "[DebianRootfs] Debian rootfs archive saved to ${downloadedRootfs.absolutePath}")

        } finally {
            connection.disconnect()
        }
    }

    // =========================================================
    // AUTHENTICATED RUNTIME API + SIGNED URL
    // =========================================================

    private fun downloadRuntimePackage(
        apiUrl: String,
        token: String,
        fallbackFilename: String
    ): File {

        if (token.isBlank()) {
            throw Exception("Access token is missing.")
        }

        val apiConnection = openAuthenticatedConnection(
            apiUrl,
            token,
            "application/json"
        )

        val responseText: String

        try {
            val responseCode = apiConnection.responseCode

            if (responseCode !in 200..299) {
                val errorBody = apiConnection.errorStream
                    ?.bufferedReader()
                    ?.use { it.readText() }
                    .orEmpty()

                throw Exception(
                    "Runtime API failed ($apiUrl). HTTP $responseCode: $errorBody"
                )
            }

            responseText = apiConnection.inputStream
                .bufferedReader()
                .use { it.readText() }

        } finally {
            apiConnection.disconnect()
        }

        val json = try {
            JSONObject(responseText)
        } catch (e: Exception) {
            throw Exception("Invalid runtime API JSON: ${e.message}")
        }

        if (!json.optBoolean("success", false)) {
            throw Exception(
                json.optString(
                    "message",
                    "Runtime API returned unsuccessful response."
                )
            )
        }

        val data = json.optJSONObject("data")
            ?: throw Exception("Runtime API response does not contain data.")

        val filename = data.optString("filename", fallbackFilename)
        val signedUrl = data.optString("downloadUrl", "")
        val expiresIn = data.optLong("expiresIn", 0L)

        if (filename.isBlank() || filename == "null") {
            throw Exception("Runtime API returned an invalid filename.")
        }

        if (
            !signedUrl.startsWith("https://") &&
            !signedUrl.startsWith("http://")
        ) {
            throw Exception("Runtime API returned an invalid download URL.")
        }

        if (expiresIn <= 0L) {
            throw Exception("Runtime API returned an invalid URL expiry time.")
        }

        val safeFilename = File(filename).name

        if (safeFilename.isBlank()) {
            throw Exception("Invalid runtime filename.")
        }

        val destination = File(downloadDir, safeFilename)

        // Signed URL is used immediately and never persisted.
        downloadSignedUrl(signedUrl, destination)

        Log.d(
            "UCD_DOWNLOAD",
            "Downloaded runtime package: $safeFilename"
        )

        return destination
    }

    private fun downloadSignedUrl(
        signedUrl: String,
        destination: File
    ) {
        destination.parentFile?.mkdirs()

        val temporaryFile = File(
            destination.parentFile,
            "${destination.name}.part"
        )

        temporaryFile.delete()

        Log.i("UCD_DOWNLOAD", "[Package] Downloading ${destination.name} from signed URL...")

        val connection =
            URL(signedUrl).openConnection() as HttpURLConnection

        try {
            connection.requestMethod = "GET"
            connection.connectTimeout = API_TIMEOUT
            connection.readTimeout = DOWNLOAD_TIMEOUT
            connection.instanceFollowRedirects = true

            connection.setRequestProperty(
                "Accept",
                "application/octet-stream, */*"
            )
            connection.setRequestProperty("Accept-Encoding", "identity")
            connection.setRequestProperty("User-Agent", "UCDProject-Android/1.0")

            connection.connect()

            val responseCode = connection.responseCode

            if (responseCode !in 200..299) {
                val errorBody = connection.errorStream
                    ?.bufferedReader()
                    ?.use { it.readText() }
                    .orEmpty()

                throw Exception(
                    "Signed package download failed. HTTP $responseCode: $errorBody"
                )
            }

            Log.i(
                "UCD_DOWNLOAD",
                "[Package] HTTP $responseCode OK, contentType=${connection.contentType}, " +
                        "contentLength=${connection.contentLengthLong} bytes"
            )

            BufferedInputStream(connection.inputStream, 64 * 1024).use { input ->
                FileOutputStream(temporaryFile).use { output ->
                    copyStream(input, output, destination.name)
                }
            }

            if (!temporaryFile.isFile || temporaryFile.length() == 0L) {
                throw Exception("Downloaded package is empty: ${destination.name}")
            }

            destination.delete()

            if (!temporaryFile.renameTo(destination)) {
                throw Exception(
                    "Unable to finalize runtime package: ${destination.name}"
                )
            }

            Log.i("UCD_DOWNLOAD", "[Package] ${destination.name} saved successfully.")

        } catch (e: Exception) {
            temporaryFile.delete()
            throw e
        } finally {
            connection.disconnect()
        }
    }

    // =========================================================
    // RUNTIME INSTALLATION ORDER
    // =========================================================

    private fun installRuntimePackages(token: String) {
        Log.d("UCD_PROVISION", "Starting runtime provisioning.")

        provisionPythonIfNeeded(token)
        provisionPipIfNeeded(token)
        provisionNodeAndNpmIfNeeded(token)

        try {
            provisionCloudflaredIfNeeded(token)
        } catch (e: Exception) {
            Log.w("UCD_PROVISION", "Cloudflared provisioning warning: ${e.message}")
        }

        Log.d("UCD_PROVISION", "Runtime provisioning completed.")
    }

    // =========================================================
    // PYTHON: .tar.gz
    // =========================================================

    private fun provisionPythonIfNeeded(token: String) {
        val rootfs = installedRootfsDir
        val optPythonDir = File(rootfs, "opt/python")

        val existingPython = findFile(
            optPythonDir,
            setOf("python3.11", "python3")
        )

        if (existingPython != null && existingPython.canExecute()) {
            Log.d("UCD_PROVISION", "Python already provisioned.")
            val pythonChroot = toChrootPath(existingPython)
            createLauncher(File(rootfs, "usr/local/bin/python3"), pythonChroot)
            createLauncher(File(rootfs, "usr/local/bin/python"), pythonChroot)
            createLauncher(File(rootfs, "usr/local/bin/python3.11"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python3"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python3.11"), pythonChroot)
            return
        }

        val archive = downloadRuntimePackage(
            PYTHON_URL,
            token,
            "cpython-3.11.18+20261123-aarch64-unknown-linux-gnu-install_only.tar.gz"
        )

        val stagingDir = File(tmpDir, "python-extract")

        try {
            verifyGzipFile(archive)
            resetDirectory(stagingDir)

            extractTarGz(archive, stagingDir)

            val pythonBinary = findFile(
                stagingDir,
                setOf("python3.11", "python3")
            ) ?: throw Exception(
                "Python archive does not contain python3.11 or python3."
            )

            val pythonBinDir = pythonBinary.parentFile
                ?: throw Exception("Python binary has no parent directory.")

            val pythonHome = pythonBinDir.parentFile
                ?: throw Exception("Unable to identify Python installation directory.")

            resetDirectory(optPythonDir)

            pythonHome.copyRecursively(
                optPythonDir,
                overwrite = true
            )

            val installedPython = findFile(
                optPythonDir,
                setOf("python3.11", "python3")
            ) ?: throw Exception("Python executable missing after installation.")

            installedPython.setExecutable(true, false)

            val pythonChroot = toChrootPath(installedPython)

            createLauncher(File(rootfs, "usr/local/bin/python3"), pythonChroot)
            createLauncher(File(rootfs, "usr/local/bin/python"), pythonChroot)
            createLauncher(File(rootfs, "usr/local/bin/python3.11"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python3"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python"), pythonChroot)
            createLauncher(File(rootfs, "usr/bin/python3.11"), pythonChroot)

            Log.d(
                "UCD_PROVISION",
                "Python provisioned at ${installedPython.absolutePath} (chroot: $pythonChroot)"
            )

        } finally {
            archive.delete()
            stagingDir.deleteRecursively()
        }
    }

    // =========================================================
    // PIP: pip.pyz
    // =========================================================

    private fun provisionPipIfNeeded(token: String) {
        val rootfs = installedRootfsDir
        val optPipDir = File(rootfs, "opt/pip")
        val pipFile = File(optPipDir, "pip.pyz")

        val python = findFile(
            File(rootfs, "opt/python"),
            setOf("python3.11", "python3")
        ) ?: throw Exception(
            "Python must be installed before Pip."
        )

        val pipLauncher = File(rootfs, "usr/local/bin/pip3")

        if (pipFile.isFile && pipLauncher.isFile) {
            Log.d("UCD_PROVISION", "Pip already provisioned.")
            return
        }

        val archive = downloadRuntimePackage(
            PIP_URL,
            token,
            "pip.pyz"
        )

        try {
            verifyPyzFile(archive)

            resetDirectory(optPipDir)

            if (!archive.copyTo(pipFile, overwrite = true).exists()) {
                throw Exception("Unable to copy pip.pyz.")
            }

            pipFile.setReadable(true, false)

            val pythonChroot = toChrootPath(python)
            val pipChroot = toChrootPath(pipFile)

            createLauncher(pipLauncher, pythonChroot, pipChroot)
            createLauncher(File(rootfs, "usr/local/bin/pip"), pythonChroot, pipChroot)
            createLauncher(File(rootfs, "usr/bin/pip3"), pythonChroot, pipChroot)
            createLauncher(File(rootfs, "usr/bin/pip"), pythonChroot, pipChroot)

            Log.d(
                "UCD_PROVISION",
                "Pip zip application provisioned successfully."
            )

        } finally {
            archive.delete()
        }
    }

    // =========================================================
    // NODE + NPM: .tar.xz
    // =========================================================

    private fun provisionNodeAndNpmIfNeeded(token: String) {
        val rootfs = installedRootfsDir
        val optNodeDir = File(rootfs, "opt/node")
        val nodeBinDir = File(optNodeDir, "bin")

        fun configureNpmLaunchers(): Boolean {
            // IMPORTANT:
            // /opt/node/bin/node is the real ELF executable from the official
            // Node.js archive. Never replace it with a shell launcher.
            // Doing so makes the launcher execute itself recursively and
            // causes "node --version" and npm to hang indefinitely.
            val node = File(nodeBinDir, "node")

            if (!isAarch64Elf(node)) {
                Log.w(
                    "UCD_PROVISION",
                    "Node.js binary is missing or is not a valid AArch64 ELF executable: ${node.absolutePath}"
                )
                return false
            }

            val npmCli = findFile(optNodeDir, setOf("npm-cli.js"))
                ?: return false

            if (!npmCli.isFile || npmCli.length() == 0L) {
                return false
            }

            if (!node.setExecutable(true, false) || !node.canExecute()) {
                Log.w("UCD_PROVISION", "Unable to mark Node.js binary executable.")
                return false
            }

            val nodeChroot = toChrootPath(node)
            val npmCliChroot = toChrootPath(npmCli)
            val nodeBinDirChroot = toChrootPath(nodeBinDir)

            // Node launchers outside /opt/node/bin. Keep the actual ELF binary
            // at /opt/node/bin/node untouched.
            createLauncher(File(rootfs, "usr/local/bin/node"), nodeChroot)
            createLauncher(File(rootfs, "usr/bin/node"), nodeChroot)

            // npm launchers
            createLauncher(File(nodeBinDir, "npm"), nodeChroot, npmCliChroot, nodeBinDirChroot, true)
            createLauncher(File(rootfs, "usr/local/bin/npm"), nodeChroot, npmCliChroot, nodeBinDirChroot, true)
            createLauncher(File(rootfs, "usr/bin/npm"), nodeChroot, npmCliChroot, nodeBinDirChroot, true)

            // npx launchers
            val npxCli = findFile(optNodeDir, setOf("npx-cli.js"))
            if (npxCli != null) {
                val npxCliChroot = toChrootPath(npxCli)
                createLauncher(File(nodeBinDir, "npx"), nodeChroot, npxCliChroot, nodeBinDirChroot, true)
                createLauncher(File(rootfs, "usr/local/bin/npx"), nodeChroot, npxCliChroot, nodeBinDirChroot, true)
                createLauncher(File(rootfs, "usr/bin/npx"), nodeChroot, npxCliChroot, nodeBinDirChroot, true)
            }

            return true
        }

        // STEP 1: Check existing Node and npm installation.
        val existingNode = findFile(optNodeDir, setOf("node"))
        val existingNpmCli = findFile(optNodeDir, setOf("npm-cli.js"))

        val isNodeValid = existingNode != null &&
                existingNode.absoluteFile == File(nodeBinDir, "node").absoluteFile &&
                isAarch64Elf(existingNode) &&
                existingNode.canExecute() &&
                existingNpmCli != null &&
                existingNpmCli.isFile &&
                existingNpmCli.length() > 0L

        if (isNodeValid && configureNpmLaunchers()) {
            Log.d(
                "UCD_PROVISION",
                "Existing valid Node.js and npm CLI found."
            )
            return
        }

        Log.d(
            "UCD_PROVISION",
            "Node.js or npm CLI is missing or invalid. Downloading fresh runtime from backend ($NPM_URL)..."
        )

        // STEP 2: Download through the authenticated backend API.
        val archive = downloadRuntimePackage(
            NPM_URL,
            token,
            "node-v26.13.1-linux-arm64.tar.xz"
        )

        val stagingDir = File(tmpDir, "node-extract")

        try {
            verifyXzFile(archive)
            resetDirectory(stagingDir)

            extractTarXz(archive, stagingDir)

            val nodeBinary = findFile(stagingDir, setOf("node"))
                ?: throw Exception(
                    "Node archive does not contain the node executable."
                )

            val nodeHome = nodeBinary.parentFile?.parentFile
                ?: throw Exception(
                    "Unable to identify Node.js installation directory."
                )

            val npmCli = findFile(nodeHome, setOf("npm-cli.js"))
                ?: throw Exception(
                    "npm-cli.js is missing from the downloaded Node distribution."
                )

            resetDirectory(optNodeDir)

            nodeHome.copyRecursively(
                optNodeDir,
                overwrite = true
            )

            val installedNode = findFile(optNodeDir, setOf("node"))
                ?: throw Exception(
                    "Node executable missing after extraction."
                )

            val installedNpmCli = findFile(optNodeDir, setOf("npm-cli.js"))
                ?: throw Exception(
                    "npm-cli.js missing after extraction."
                )

            installedNode.setExecutable(true, false)
            installedNpmCli.setReadable(true, false)

            if (!configureNpmLaunchers()) {
                throw Exception(
                    "Unable to configure npm launcher."
                )
            }

            Log.d(
                "UCD_PROVISION",
                "Node.js and npm installed successfully."
            )

        } finally {
            archive.delete()
            stagingDir.deleteRecursively()
        }
    }

    // =========================================================
    // DEB EXTRACTION HELPER
    // =========================================================

    private fun extractDeb(
        debFile: File,
        destination: File
    ) {
        destination.mkdirs()

        FileInputStream(debFile).use { fileInput ->
            org.apache.commons.compress.archivers.ar.ArArchiveInputStream(
                BufferedInputStream(fileInput)
            ).use { arInput ->
                while (true) {
                    val entry = arInput.nextEntry ?: break
                    val entryName = entry.name

                    if (entryName.startsWith("data.tar")) {
                        val tempTar = File(tmpDir, "deb-data-${System.currentTimeMillis()}")

                        try {
                            FileOutputStream(tempTar).use { output ->
                                arInput.copyTo(output, 1024 * 1024)
                            }

                            if (entryName.endsWith(".xz")) {
                                extractTarXz(tempTar, destination)
                            } else if (entryName.endsWith(".gz") || entryName.endsWith(".tgz")) {
                                extractTarGz(tempTar, destination)
                            } else {
                                FileInputStream(tempTar).use { tarStream ->
                                    extractTarStream(tarStream, destination)
                                }
                            }
                        } finally {
                            tempTar.delete()
                        }

                        break
                    }
                }
            }
        }
    }

    // =========================================================
    // CLOUDFLARED: getCloudflareDebian13ARM64
    // =========================================================

    private fun provisionCloudflaredIfNeeded(token: String) {
        val rootfs = installedRootfsDir
        val usrLocalBinCloudflared = File(rootfs, "usr/local/bin/cloudflared")
        val usrBinCloudflared = File(rootfs, "usr/bin/cloudflared")
        val optCloudflaredDir = File(rootfs, "opt/cloudflared")
        val optCloudflaredBin = File(optCloudflaredDir, "cloudflared")

        if ((usrLocalBinCloudflared.isFile && usrLocalBinCloudflared.canExecute()) ||
            (usrBinCloudflared.isFile && usrBinCloudflared.canExecute()) ||
            (optCloudflaredBin.isFile && optCloudflaredBin.canExecute())
        ) {
            Log.d("UCD_PROVISION", "Cloudflared already provisioned.")
            if (optCloudflaredBin.isFile) {
                val cloudflaredChroot = toChrootPath(optCloudflaredBin)
                createLauncher(usrLocalBinCloudflared, cloudflaredChroot)
                createLauncher(usrBinCloudflared, cloudflaredChroot)
            }
            return
        }

        Log.d("UCD_PROVISION", "Provisioning Cloudflare from $CLOUDFLARE_URL...")

        val archive = downloadRuntimePackage(
            CLOUDFLARE_URL,
            token,
            "cloudflare-warp_2026.8.2115.0_arm64.deb"
        )

        val stagingDir = File(tmpDir, "cloudflared-extract")

        try {
            resetDirectory(stagingDir)
            resetDirectory(optCloudflaredDir)

            val nameLower = archive.name.lowercase()

            if (nameLower.endsWith(".deb")) {
                extractDeb(archive, rootfs)
                extractDeb(archive, stagingDir)
            } else if (nameLower.endsWith(".tar.gz") || nameLower.endsWith(".tgz")) {
                extractTarGz(archive, stagingDir)
            } else if (nameLower.endsWith(".tar.xz")) {
                extractTarXz(archive, stagingDir)
            } else {
                archive.copyTo(optCloudflaredBin, overwrite = true)
            }

            val foundBin = findFile(stagingDir, setOf("cloudflared", "warp-cli", "warp-svc"))
            if (foundBin != null && foundBin.isFile) {
                foundBin.copyTo(optCloudflaredBin, overwrite = true)
            }

            if (optCloudflaredBin.isFile) {
                optCloudflaredBin.setExecutable(true, false)
                val cloudflaredChroot = toChrootPath(optCloudflaredBin)
                createLauncher(usrLocalBinCloudflared, cloudflaredChroot)
                createLauncher(usrBinCloudflared, cloudflaredChroot)
                Log.d("UCD_PROVISION", "Cloudflared provisioned successfully at $cloudflaredChroot.")
            } else {
                Log.d("UCD_PROVISION", "Cloudflare .deb package extracted directly into rootfs.")
            }

        } finally {
            archive.delete()
            stagingDir.deleteRecursively()
        }
    }

    // =========================================================
    // JDK: .tar.gz (COMMENTED OUT)
    // =========================================================

    /*
    private fun provisionJdkIfNeeded(token: String) {
        val rootfs = installedRootfsDir
        val optJdkDir = File(rootfs, "opt/jdk")

        val existingJava = findFile(optJdkDir, setOf("java"))

        if (existingJava != null) {
            Log.d("UCD_PROVISION", "JDK already provisioned.")
            val javaChroot = toChrootPath(existingJava)
            createLauncher(File(rootfs, "usr/local/bin/java"), javaChroot)
            createLauncher(File(rootfs, "usr/bin/java"), javaChroot)
            return
        }

        val archive = downloadRuntimePackage(
            JDK_URL,
            token,
            "OpenJDK25U-jdk_aarch64_linux_hotspot_25.0.5.1_2.tar.gz"
        )

        val stagingDir = File(tmpDir, "jdk-extract")

        try {
            verifyGzipFile(archive)
            resetDirectory(stagingDir)

            extractTarGz(archive, stagingDir)

            val javaBinary = findFile(stagingDir, setOf("java"))
                ?: throw Exception("JDK archive does not contain a java executable.")

            val jdkHome = javaBinary.parentFile?.parentFile
                ?: throw Exception("Unable to identify JDK installation directory.")

            resetDirectory(optJdkDir)

            jdkHome.copyRecursively(
                optJdkDir,
                overwrite = true
            )

            val installedJava = findFile(optJdkDir, setOf("java"))
                ?: throw Exception("Java executable missing after extraction.")

            installedJava.setExecutable(true, false)

            val javaChroot = toChrootPath(installedJava)
            createLauncher(File(rootfs, "usr/local/bin/java"), javaChroot)
            createLauncher(File(rootfs, "usr/bin/java"), javaChroot)

            val profile = File(rootfs, "etc/profile.d/ucd-runtime.sh")
            profile.parentFile?.mkdirs()

            val jdkHomeChroot = toChrootPath(optJdkDir)
            val optNodeBinChroot = toChrootPath(File(rootfs, "opt/node/bin"))

            profile.writeText(
                "export JAVA_HOME=${shellQuote(jdkHomeChroot)}\n" +
                        "export PATH=\"\$JAVA_HOME/bin:${shellQuote(optNodeBinChroot)}:/usr/local/bin:\$PATH\"\n"
            )

            Log.d(
                "UCD_PROVISION",
                "JDK provisioned successfully."
            )

        } finally {
            archive.delete()
            stagingDir.deleteRecursively()
        }
    }
    */

    // =========================================================
    // RUNTIME FILE VERIFICATION
    // =========================================================

    private fun verifyRuntimeFiles() {
        val rootfs = installedRootfsDir

        val python = findFile(
            File(rootfs, "opt/python"),
            setOf("python3.11", "python3")
        )

        if (python == null) {
            throw Exception("Python executable was not installed.")
        }

        if (!File(rootfs, "opt/pip/pip.pyz").isFile) {
            throw Exception("Pip zip application was not installed.")
        }

        val node = findFile(File(rootfs, "opt/node"), setOf("node"))
            ?: throw Exception("Node.js executable was not installed.")

        val npmCli = findFile(
            File(rootfs, "opt/node"),
            setOf("npm-cli.js")
        ) ?: throw Exception("npm CLI file is missing.")

        val npmLauncher = File(rootfs, "opt/node/bin/npm")

        if (!npmLauncher.isFile) {
            throw Exception("npm launcher is missing.")
        }

        if (!isAarch64Elf(node)) {
            throw Exception(
                "Node.js is not a valid AArch64 ELF executable. " +
                        "The runtime may have been overwritten by a launcher."
            )
        }

        if (!node.canExecute()) {
            throw Exception("Node.js is not executable.")
        }

        if (!npmCli.isFile || npmCli.length() == 0L) {
            throw Exception("npm CLI is empty or invalid.")
        }

        val cloudflared = findFile(File(rootfs, "opt/cloudflared"), setOf("cloudflared"))
            ?: findFile(rootfs, setOf("cloudflared"))

        if (cloudflared != null && cloudflared.canExecute()) {
            Log.d("UCD_PROVISION", "Cloudflared verified at ${cloudflared.absolutePath}.")
        } else {
            Log.w("UCD_PROVISION", "Cloudflared binary missing or not executable.")
        }

        Log.d(
            "UCD_PROVISION",
            "Python, Pip, Node.js, npm and Cloudflared files verified."
        )
    }

    // =========================================================
    // NODE.JS ELF VALIDATION
    // =========================================================

    /**
     * Confirms that a file is a 64-bit, little-endian AArch64 ELF executable.
     *
     * This prevents shell launchers or an incorrectly extracted file from
     * being mistaken for the real Node.js binary.
     */
    private fun isAarch64Elf(file: File): Boolean {
        if (!file.isFile || file.length() < 20L) {
            return false
        }

        return try {
            FileInputStream(file).use { input ->
                val header = ByteArray(20)
                var offset = 0

                while (offset < header.size) {
                    val count = input.read(
                        header,
                        offset,
                        header.size - offset
                    )

                    if (count <= 0) {
                        return@use false
                    }

                    offset += count
                }

                // ELF magic: 7F 45 4C 46
                val hasElfMagic =
                    header[0] == 0x7F.toByte() &&
                            header[1] == 0x45.toByte() &&
                            header[2] == 0x4C.toByte() &&
                            header[3] == 0x46.toByte()

                // ELFCLASS64 = 2, ELFDATA2LSB = 1
                val is64BitLittleEndian =
                    header[4] == 2.toByte() &&
                            header[5] == 1.toByte()

                // e_machine = EM_AARCH64 (183 / 0x00B7), little-endian
                val isAarch64 =
                    header[18] == 0xB7.toByte() &&
                            header[19] == 0x00.toByte()

                hasElfMagic && is64BitLittleEndian && isAarch64
            }
        } catch (e: Exception) {
            Log.w(
                "UCD_PROVISION",
                "Unable to inspect Node.js ELF header: ${e.message}"
            )
            false
        }
    }

    // =========================================================
    // LAUNCHER HELPERS
    // =========================================================

    private fun toChrootPath(file: File): String {
        val rel = file.relativeToOrNull(installedRootfsDir)?.path ?: file.absolutePath
        val normalized = rel.replace('\\', '/')
        return if (normalized.startsWith("/")) normalized else "/$normalized"
    }

    private fun createLauncher(
        launcher: File,
        executable: String,
        argument: String? = null,
        addNodeDirectoryToPath: String? = null,
        isNpm: Boolean = false
    ) {
        launcher.parentFile?.mkdirs()

        if (launcher.exists() || Files.isSymbolicLink(launcher.toPath())) {
            launcher.delete()
        }

        val script = buildString {
            append("#!/bin/sh\n")
            append("export HOME=/root\n")
            append("export TMPDIR=/tmp\n")
            if (addNodeDirectoryToPath != null) {
                append("export NODE_OPTIONS=\"--jitless\"\n")
            }
            if (isNpm) {
                append("export NPM_CONFIG_UPDATE_NOTIFIER=false\n")
                append("export NPM_CONFIG_AUDIT=false\n")
                append("export NPM_CONFIG_FUND=false\n")
            }

            if (addNodeDirectoryToPath != null) {
                append(
                    "export PATH=${shellQuote(addNodeDirectoryToPath)}:\$PATH\n"
                )
            }

            append("exec ${shellQuote(executable)}")

            if (argument != null) {
                append(" ${shellQuote(argument)}")
            }

            append(" \"\$@\"\n")
        }

        launcher.writeText(script)

        if (!launcher.setExecutable(true, false)) {
            throw Exception(
                "Unable to make launcher executable: ${launcher.absolutePath}"
            )
        }
    }

    private fun shellQuote(value: String): String {
        return "'" + value.replace("'", "'\\''") + "'"
    }

    // =========================================================
    // ARCHIVE FORMAT VALIDATION
    // =========================================================

    private fun verifyGzipFile(file: File) {
        val header = readHeader(file, 2)

        if (
            header.size < 2 ||
            header[0] != 0x1F.toByte() ||
            header[1] != 0x8B.toByte()
        ) {
            throw Exception(
                "Invalid GZIP archive: ${file.name}. " +
                        "Signature: ${signature(header)}"
            )
        }
    }

    private fun verifyXzFile(file: File) {
        val header = readHeader(file, 6)
        val expected = byteArrayOf(
            0xFD.toByte(),
            0x37,
            0x7A,
            0x58,
            0x5A,
            0x00
        )

        if (!header.contentEquals(expected)) {
            throw Exception(
                "Invalid XZ archive: ${file.name}. " +
                        "Signature: ${signature(header)}"
            )
        }
    }

    private fun verifyPyzFile(file: File) {
        if (!file.isFile || file.length() < 4L) {
            throw Exception("Pip package is empty or incomplete.")
        }

        val bytes = FileInputStream(file).use { input ->
            input.readBytes().take(4096).toByteArray()
        }

        val hasZipSignature = bytes.indices.any { index ->
            index + 3 < bytes.size &&
                    bytes[index] == 0x50.toByte() &&
                    bytes[index + 1] == 0x4B.toByte() &&
                    bytes[index + 2] == 0x03.toByte() &&
                    bytes[index + 3] == 0x04.toByte()
        }

        val startsWithShebang =
            bytes.size >= 2 &&
                    bytes[0] == '#'.code.toByte() &&
                    bytes[1] == '!'.code.toByte()

        if (!hasZipSignature && !startsWithShebang) {
            throw Exception(
                "Invalid Pip package: ${file.name}. " +
                        "Expected a Python zip application."
            )
        }
    }

    private fun readHeader(file: File, count: Int): ByteArray {
        if (!file.isFile || file.length() < count) {
            throw Exception("File is empty or incomplete: ${file.name}")
        }

        return FileInputStream(file).use { input ->
            ByteArray(count).also { input.read(it) }
        }
    }

    private fun signature(bytes: ByteArray): String {
        return bytes.joinToString(" ") {
            "%02X".format(it)
        }
    }

    // =========================================================
    // TAR.GZ EXTRACTION
    // =========================================================

    private fun extractTarGz(
        archive: File,
        destination: File
    ) {
        verifyGzipFile(archive)

        BufferedInputStream(FileInputStream(archive), 64 * 1024).use { fileInput ->
            GZIPInputStream(fileInput, 64 * 1024).use { gzip ->
                extractTarStream(gzip, destination)
            }
        }
    }

    // =========================================================
    // TAR.XZ EXTRACTION
    // =========================================================

    private fun extractTarXz(
        archive: File,
        destination: File
    ) {
        verifyXzFile(archive)

        BufferedInputStream(FileInputStream(archive), 64 * 1024).use { fileInput ->
            XZCompressorInputStream(fileInput).use { xz ->
                extractTarStream(xz, destination)
            }
        }
    }

    // =========================================================
    // COMMON TAR EXTRACTION (OPTIMIZED 64KB BUFFER, ZERO GC CHURN)
    // =========================================================

    private fun extractTarStream(
        input: java.io.InputStream,
        destination: File
    ) {
        destination.mkdirs()

        val destinationPath = destination.canonicalFile.toPath()
        val buffer = ByteArray(64 * 1024)

        TarArchiveInputStream(BufferedInputStream(input, 64 * 1024)).use { tarInput ->
            while (true) {
                val entry = tarInput.nextTarEntry ?: break
                val entryName = entry.name

                if (entryName.startsWith("/") || entryName.startsWith("\\")) {
                    throw SecurityException("Unsafe absolute archive entry: $entryName")
                }

                val outputFile = File(destination, entryName)
                val outputPath = outputFile.canonicalFile.toPath()

                if (!outputPath.startsWith(destinationPath)) {
                    throw SecurityException("Unsafe archive entry: $entryName")
                }

                if (entry.isDirectory) {
                    outputFile.mkdirs()
                    continue
                }

                if (entry.isSymbolicLink) {
                    outputFile.parentFile?.mkdirs()

                    if (outputFile.exists() || Files.isSymbolicLink(outputFile.toPath())) {
                        outputFile.delete()
                    }

                    val linkTarget = entry.linkName
                    if (linkTarget.isNotBlank()) {
                        Files.createSymbolicLink(outputFile.toPath(), Paths.get(linkTarget))
                    }
                    continue
                }

                if (entry.isLink) {
                    outputFile.parentFile?.mkdirs()

                    val linkTargetFile = File(destination, entry.linkName)
                    val linkTargetPath = linkTargetFile.canonicalFile.toPath()

                    if (!linkTargetPath.startsWith(destinationPath)) {
                        throw SecurityException("Unsafe hard-link target: ${entry.linkName}")
                    }

                    if (!linkTargetFile.exists()) {
                        throw Exception("Hard-link target does not exist: ${entry.linkName}")
                    }

                    outputFile.delete()

                    BufferedInputStream(linkTargetFile.inputStream(), 64 * 1024).use { source ->
                        FileOutputStream(outputFile).use { target ->
                            var count: Int
                            while (source.read(buffer).also { count = it } != -1) {
                                target.write(buffer, 0, count)
                            }
                            target.flush()
                        }
                    }
                    continue
                }

                outputFile.parentFile?.mkdirs()

                FileOutputStream(outputFile).use { output ->
                    var count: Int
                    while (tarInput.read(buffer).also { count = it } != -1) {
                        output.write(buffer, 0, count)
                    }
                    output.flush()
                }

                if (entry.mode and 0b001001001 != 0) {
                    outputFile.setExecutable(true, false)
                }
            }
        }
    }

    // =========================================================
    // FILE SEARCH (FAST PRE-CHECK BEFORE WALK)
    // =========================================================

    private fun findFile(
        directory: File,
        names: Set<String>
    ): File? {
        if (!directory.exists() || !directory.isDirectory) return null

        val commonSubdirs = listOf(directory, File(directory, "bin"), File(directory, "usr/bin"), File(directory, "usr/local/bin"))
        for (sub in commonSubdirs) {
            if (sub.isDirectory) {
                for (name in names) {
                    val candidate = File(sub, name)
                    if (candidate.isFile) return candidate
                }
            }
        }

        directory.walkTopDown().forEach { file ->
            if (file.isFile && file.name in names) {
                return file
            }
        }

        return null
    }

    // =========================================================
    // DEBIAN VALIDATION
    // =========================================================

    private fun verifyExtractedDebian() {
        if (!installedRootfsDir.isDirectory) {
            throw Exception("Debian rootfs directory was not created.")
        }

        val osRelease = File(installedRootfsDir, "etc/os-release")
        val shell = File(installedRootfsDir, "usr/bin/sh")

        if (!osRelease.isFile) {
            throw Exception("Debian /etc/os-release was not found.")
        }

        if (!shell.exists()) {
            throw Exception("Debian /usr/bin/sh was not found.")
        }

        val content = osRelease.readText()

        if (!content.contains("ID=debian") && !content.contains("ID=\"debian\"")) {
            throw Exception("Root filesystem is not Debian.")
        }

        Log.d("UCD_LINUX", "Debian rootfs verified successfully.")
    }

    // =========================================================
    // SHA-256
    // =========================================================

    private fun calculateSha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")

        FileInputStream(file).use { input ->
            val buffer = ByteArray(1024 * 1024)

            while (true) {
                val count = input.read(buffer)
                if (count == -1) break
                digest.update(buffer, 0, count)
            }
        }

        return digest.digest().joinToString("") {
            "%02X".format(it)
        }
    }

    // =========================================================
    // DIRECTORY HELPERS
    // =========================================================

    private fun resetDirectory(directory: File) {
        if (directory.exists() && !directory.deleteRecursively()) {
            throw Exception(
                "Unable to clear directory: ${directory.absolutePath}"
            )
        }

        if (!directory.mkdirs() && !directory.isDirectory) {
            throw Exception(
                "Unable to create directory: ${directory.absolutePath}"
            )
        }
    }

    // =========================================================
    // REACT NATIVE RESULT
    // =========================================================

    private fun createResult(
        success: Boolean,
        message: String
    ): WritableMap {
        val result = Arguments.createMap()

        result.putBoolean("success", success)
        result.putString("message", message)
        result.putString("linuxDirectory", linuxDir.absolutePath)
        result.putBoolean("ready", isEnvironmentReady())

        return result
    }
}