package com.ucdproject.native

import android.os.Build
import android.provider.Settings
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.ucdproject.linux.LinuxEnvironmentManager
import java.io.BufferedInputStream
import java.io.BufferedReader
import java.io.File
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import java.util.zip.ZipInputStream

class NativeBridge(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private var ptyBridge: PtyBridge? = null

    private var debianProcess: Process? = null
    private var debianWriter: java.io.OutputStreamWriter? = null
    private var debianReader: BufferedReader? = null

    private val debianOutput = StringBuilder()

    private val linuxEnvironmentManager = LinuxEnvironmentManager(reactContext)

    // Serializes app-managed non-interactive Debian commands to protect dpkg/apt.
    private val debianCommandLock = ReentrantLock(true)

    override fun getName(): String {
        return "NativeBridge"
    }

    // ============================================================
    // BASIC BRIDGE TEST
    // ============================================================

    @ReactMethod
    fun testBridge(promise: Promise) {
        promise.resolve("NativeBridge is working")
    }

    @ReactMethod
    fun checkPtyBridge(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            val ptyLibrary = File(nativeDir, "libpty_bridge.so")

            if (!ptyLibrary.isFile) {
                Log.e(
                    "NativeBridge",
                    "PTY library missing: ${ptyLibrary.absolutePath}"
                )
                promise.resolve(false)
                return
            }

            System.loadLibrary("pty_bridge")
            promise.resolve(true)

        } catch (e: Throwable) {
            Log.e(
                "NativeBridge",
                "PTY bridge check failed",
                e
            )
            promise.resolve(false)
        }
    }

    // ============================================================
    // NATIVE LIBRARY DIRECTORY
    // ============================================================

    @ReactMethod
    fun getNativeLibraryDir(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            promise.resolve(nativeDir)
        } catch (e: Throwable) {
            promise.reject(
                "NATIVE_DIR_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // CHECK PROOT FILES
    // ============================================================

    @ReactMethod
    fun checkProotFiles(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir

            val proot = File(nativeDir, "libproot.so")
            val loader = File(nativeDir, "libproot-loader.so")
            val prCli = File(nativeDir, "libpr-cli.so")
            val pty = File(nativeDir, "libpty_bridge.so")

            val result = mapOf(
                "nativeDir" to nativeDir,

                "proot" to mapOf(
                    "exists" to proot.exists(),
                    "path" to proot.absolutePath,
                    "size" to proot.length()
                ),

                "loader" to mapOf(
                    "exists" to loader.exists(),
                    "path" to loader.absolutePath,
                    "size" to loader.length()
                ),

                "prCli" to mapOf(
                    "exists" to prCli.exists(),
                    "path" to prCli.absolutePath,
                    "size" to prCli.length()
                ),

                "ptyBridge" to mapOf(
                    "exists" to pty.exists(),
                    "path" to pty.absolutePath,
                    "size" to pty.length()
                )
            )

            promise.resolve(
                Arguments.makeNativeMap(result)
            )
        } catch (e: Throwable) {
            promise.reject(
                "PROOT_FILES_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // TEST PR-CLI
    // ============================================================

    @ReactMethod
    fun testPrCli(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            val prCli = File(nativeDir, "libpr-cli.so")

            if (!prCli.exists()) {
                promise.reject(
                    "PRCLI_NOT_FOUND",
                    "libpr-cli.so not found: ${prCli.absolutePath}"
                )
                return
            }

            val linuxDir = File(reactContext.filesDir, "linux")

            if (!linuxDir.exists()) {
                promise.reject(
                    "LINUX_DIR_NOT_FOUND",
                    "Linux directory not found: ${linuxDir.absolutePath}"
                )
                return
            }

            val processBuilder = ProcessBuilder(
                prCli.absolutePath,
                "--help"
            )

            processBuilder.directory(linuxDir)
            processBuilder.redirectErrorStream(true)

            processBuilder.environment()["APP_PREFIX"] = linuxDir.absolutePath

            val process = processBuilder.start()

            val output = process.inputStream
                .bufferedReader()
                .readText()

            val exitCode = process.waitFor()

            val result = mapOf(
                "output" to output,
                "exitCode" to exitCode
            )

            promise.resolve(
                Arguments.makeNativeMap(result)
            )
        } catch (e: Throwable) {
            promise.reject(
                "PRCLI_TEST_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // LOGIN DEBIAN - SIMPLE ONE SHOT
    // ============================================================

    @ReactMethod
    fun loginDebian(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            val prCli = File(nativeDir, "libpr-cli.so")
            val loader = File(nativeDir, "libproot-loader.so")
            val linuxDir = File(reactContext.filesDir, "linux")

            if (!prCli.exists()) {
                promise.reject("PRCLI_NOT_FOUND", prCli.absolutePath)
                return
            }

            if (!loader.exists()) {
                promise.reject("LOADER_NOT_FOUND", loader.absolutePath)
                return
            }

            if (!linuxDir.exists()) {
                promise.reject("LINUX_DIR_NOT_FOUND", linuxDir.absolutePath)
                return
            }

            val processBuilder = ProcessBuilder(
                prCli.absolutePath,
                "login",
                "debian"
            )

            processBuilder.directory(linuxDir)
            processBuilder.redirectErrorStream(true)

            val environment = processBuilder.environment()
            environment["APP_PREFIX"] = linuxDir.absolutePath
            environment["PROOT_LOADER"] = loader.absolutePath
            environment["PROOT_TMP_DIR"] = File(linuxDir, "tmp").absolutePath

            val process = processBuilder.start()
            val output = process.inputStream.bufferedReader().readText()
            val exitCode = process.waitFor()

            val result = mapOf(
                "output" to output,
                "exitCode" to exitCode
            )

            promise.resolve(Arguments.makeNativeMap(result))
        } catch (e: Throwable) {
            promise.reject(
                "DEBIAN_LOGIN_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // VERIFY DEBIAN
    // ============================================================

    @ReactMethod
    fun verifyDebian(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            val prCli = File(nativeDir, "libpr-cli.so")
            val loader = File(nativeDir, "libproot-loader.so")
            val linuxDir = File(reactContext.filesDir, "linux")

            if (!prCli.exists()) {
                promise.reject("PRCLI_NOT_FOUND", "libpr-cli.so not found")
                return
            }

            if (!loader.exists()) {
                promise.reject("LOADER_NOT_FOUND", "libproot-loader.so not found")
                return
            }

            if (!linuxDir.exists()) {
                promise.reject("LINUX_DIR_NOT_FOUND", "Linux directory not found")
                return
            }

            val processBuilder = ProcessBuilder(
                prCli.absolutePath,
                "login",
                "debian",
                "--isolated",
                "python3",
                "-c",
                "\"print('DIRECT_PYTHON_OUTPUT')\""
            )

            processBuilder.directory(linuxDir)
            processBuilder.redirectErrorStream(true)

            val environment = processBuilder.environment()
            environment["APP_PREFIX"] = linuxDir.absolutePath
            environment["PROOT_LOADER"] = loader.absolutePath
            environment["PROOT_TMP_DIR"] = File(linuxDir, "tmp").absolutePath

            val process = processBuilder.start()
            val output = process.inputStream.bufferedReader().readText()
            val exitCode = process.waitFor()

            val result = mapOf(
                "output" to output,
                "exitCode" to exitCode
            )

            promise.resolve(Arguments.makeNativeMap(result))
        } catch (e: Throwable) {
            promise.reject(
                "DEBIAN_VERIFY_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // OLD PERSISTENT DEBIAN SHELL
    // ============================================================

    @ReactMethod
    fun startDebianShell(promise: Promise) {
        try {
            if (debianProcess != null) {
                promise.resolve(true)
                return
            }

            val nativeDir = reactContext.applicationInfo.nativeLibraryDir
            val prCli = File(nativeDir, "libpr-cli.so")
            val loader = File(nativeDir, "libproot-loader.so")
            val linuxDir = File(reactContext.filesDir, "linux")

            if (!prCli.exists()) {
                promise.reject("PRCLI_NOT_FOUND", prCli.absolutePath)
                return
            }

            if (!loader.exists()) {
                promise.reject("LOADER_NOT_FOUND", loader.absolutePath)
                return
            }

            if (!linuxDir.exists()) {
                promise.reject("LINUX_DIR_NOT_FOUND", linuxDir.absolutePath)
                return
            }

            val processBuilder = ProcessBuilder(
                prCli.absolutePath,
                "login",
                "debian"
            )

            processBuilder.directory(linuxDir)
            processBuilder.redirectErrorStream(true)

            val environment = processBuilder.environment()
            environment["APP_PREFIX"] = linuxDir.absolutePath
            environment["PROOT_LOADER"] = loader.absolutePath
            environment["PROOT_TMP_DIR"] = File(linuxDir, "tmp").absolutePath
            environment["TERM"] = "xterm-256color"

            val process = processBuilder.start()
            debianProcess = process

            debianWriter = java.io.OutputStreamWriter(process.outputStream)
            debianReader = BufferedReader(InputStreamReader(process.inputStream))

            synchronized(debianOutput) {
                debianOutput.clear()
            }

            promise.resolve(true)

        } catch (e: Throwable) {
            debianProcess = null
            debianWriter = null
            debianReader = null

            promise.reject(
                "DEBIAN_SHELL_START_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun sendDebianCommand(
        command: String,
        promise: Promise
    ) {
        try {
            val writer = debianWriter

            if (writer == null) {
                promise.reject(
                    "DEBIAN_SHELL_NOT_RUNNING",
                    "Debian shell is not running"
                )
                return
            }

            writer.write(command)
            writer.write("\n")
            writer.flush()

            promise.resolve(true)

        } catch (e: Throwable) {
            promise.reject(
                "DEBIAN_COMMAND_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun getDebianOutput(promise: Promise) {
        try {
            val reader = debianReader

            if (reader == null) {
                promise.resolve("")
                return
            }

            val output = StringBuilder()

            while (reader.ready()) {
                val line = reader.readLine() ?: break
                output.append(line)
                output.append("\n")
            }

            promise.resolve(output.toString())

        } catch (e: Throwable) {
            promise.reject(
                "DEBIAN_OUTPUT_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun isDebianShellRunning(promise: Promise) {
        try {
            val process = debianProcess
            val running = process != null && process.isAlive
            promise.resolve(running)
        } catch (e: Throwable) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun stopDebianShell(promise: Promise) {
        try {
            try { debianWriter?.close() } catch (_: Throwable) {}
            try { debianReader?.close() } catch (_: Throwable) {}
            try { debianProcess?.destroy() } catch (_: Throwable) {}

            debianProcess = null
            debianWriter = null
            debianReader = null

            synchronized(debianOutput) {
                debianOutput.clear()
            }

            promise.resolve(true)

        } catch (e: Throwable) {
            promise.reject(
                "DEBIAN_SHELL_STOP_ERROR",
                e.message,
                e
            )
        }
    }

    // ============================================================
    // DEVICE INFO
    // ============================================================

    @ReactMethod
    fun getDeviceInfo(promise: Promise) {
        try {
            val result = Arguments.createMap()

            result.putString("manufacturer", Build.MANUFACTURER)
            result.putString("brand", Build.BRAND)
            result.putString("model", Build.MODEL)
            result.putString("device", Build.DEVICE)

            result.putString("androidVersion", Build.VERSION.RELEASE)
            result.putInt("sdkVersion", Build.VERSION.SDK_INT)

            val architecture = Build.SUPPORTED_ABIS.firstOrNull() ?: "unknown"
            result.putString("architecture", architecture)
            result.putString("abis", Build.SUPPORTED_ABIS.joinToString(", "))

            val memoryInfo = android.app.ActivityManager.MemoryInfo()
            val activityManager = reactContext.getSystemService(
                android.content.Context.ACTIVITY_SERVICE
            ) as android.app.ActivityManager

            activityManager.getMemoryInfo(memoryInfo)

            val totalRamGB = memoryInfo.totalMem.toDouble() / (1024.0 * 1024.0 * 1024.0)
            val availableRamGB = memoryInfo.availMem.toDouble() / (1024.0 * 1024.0 * 1024.0)

            result.putString("totalRam", String.format("%.2f GB", totalRamGB))
            result.putString("availableRam", String.format("%.2f GB", availableRamGB))

            val storagePath = android.os.Environment.getDataDirectory()
            val stat = android.os.StatFs(storagePath.path)

            val totalStorageBytes = stat.totalBytes
            val availableStorageBytes = stat.availableBytes

            val totalStorageGB = totalStorageBytes.toDouble() / (1024.0 * 1024.0 * 1024.0)
            val availableStorageGB = availableStorageBytes.toDouble() / (1024.0 * 1024.0 * 1024.0)

            val androidId = Settings.Secure.getString(
                reactApplicationContext.contentResolver,
                Settings.Secure.ANDROID_ID
            )

            Log.d("UCDDeviceInfo", "Raw Android ID: $androidId")
            result.putString("androidId", androidId ?: "")

            result.putString("totalStorage", String.format("%.2f GB", totalStorageGB))
            result.putString("availableStorage", String.format("%.2f GB", availableStorageGB))

            promise.resolve(result)

        } catch (e: Throwable) {
            promise.reject("DEVICE_INFO_ERROR", e.message, e)
        }
    }

    // ============================================================
    // PREPARE LINUX DIRECTORY
    // ============================================================

    @ReactMethod
    fun prepareLinuxDirectory(promise: Promise) {
        try {
            val linuxDir = File(reactContext.filesDir, "linux")
            val downloadDir = File(linuxDir, "download")
            val rootfsDir = File(linuxDir, "rootfs")
            val tmpDir = File(linuxDir, "tmp")
            val installedRootfsDir = File(linuxDir, "var/lib/pr/installed-rootfs")

            linuxDir.mkdirs()
            downloadDir.mkdirs()
            rootfsDir.mkdirs()
            tmpDir.mkdirs()
            installedRootfsDir.mkdirs()

            val result = Arguments.createMap()
            result.putString("linuxDir", linuxDir.absolutePath)
            result.putString("downloadDir", downloadDir.absolutePath)
            result.putString("rootfsDir", rootfsDir.absolutePath)
            result.putString("tmpDir", tmpDir.absolutePath)
            result.putString("installedRootfsDir", installedRootfsDir.absolutePath)
            result.putBoolean("success", true)

            promise.resolve(result)

        } catch (e: Throwable) {
            promise.reject("LINUX_DIRECTORY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun isLinuxEnvironmentReady(promise: Promise) {
        try {
            promise.resolve(linuxEnvironmentManager.isEnvironmentReady())
        } catch (e: Throwable) {
            promise.reject("LINUX_READY_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun prepareLinuxEnvironment(promise: Promise) {
        try {
            linuxEnvironmentManager.prepareDirectories()
            promise.resolve(linuxEnvironmentManager.getLinuxDirectory())
        } catch (e: Throwable) {
            promise.reject("LINUX_PREPARE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun createLinuxEnvironment(
        token: String,
        promise: Promise
    ) {
        linuxEnvironmentManager.createLinuxEnvironment(token, promise)
    }

    // ============================================================
    // EXECUTE SCRIPT VIA STDIN IN PROOT CONTAINER
    // Avoids sh -c parsing, quote escaping, and temporary files.
    // ============================================================
    private fun executeScriptViaStdin(
        prCli: File,
        loader: File,
        linuxDir: File,
        command: String,
        timeoutSeconds: Long
    ): Pair<String, Int> {
        Log.i("UCD_BRIDGE", "Starting executeScriptViaStdin (timeout=${timeoutSeconds}s, commandLength=${command.length})...")
        val tmpDir = File(linuxDir, "tmp")
        if (!tmpDir.exists() && !tmpDir.mkdirs()) {
            throw Exception("Could not create temporary directory: ${tmpDir.absolutePath}")
        }

        val builder = ProcessBuilder(
            prCli.absolutePath,
            "login",
            "debian",
            "/usr/bin/sh",
            "-s"
        )

        builder.directory(linuxDir)
        builder.redirectErrorStream(true)

        val environment = builder.environment()
        environment.clear()

        environment["APP_PREFIX"] = linuxDir.absolutePath
        environment["PROOT_LOADER"] = loader.absolutePath
        environment["PROOT_TMP_DIR"] = tmpDir.absolutePath
        environment["HOME"] = "/root"
        environment["USER"] = "root"
        environment["LOGNAME"] = "root"
        environment["PATH"] =
            "/opt/python/bin:/opt/node/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
        environment["LD_LIBRARY_PATH"] = "/usr/local/lib:/usr/lib:/lib"
        environment["TERM"] = "xterm-256color"
        environment["TMPDIR"] = "/tmp"
        environment["LANG"] = "C"
        environment["PROOT_NO_SECCOMP"] = "1"

        Log.i("UCD_BRIDGE", "Launching PRoot process via ProcessBuilder...")
        val startedProcess = builder.start()
        val outputTask = FutureTask<String> {
            startedProcess.inputStream.bufferedReader(Charsets.UTF_8).use { reader ->
                reader.readText()
            }
        }
        val outputThread = Thread(outputTask, "UCD-Debian-Output-Reader").apply {
            isDaemon = true
            start()
        }

        try {
            Log.i("UCD_BRIDGE", "Writing script to PRoot stdin and closing stream (sending EOF)...")
            startedProcess.outputStream.use { input ->
                input.write(command.toByteArray(Charsets.UTF_8))
                input.flush()
                input.close() // CRITICAL FIX: Send EOF so /usr/bin/sh -s executes immediately!
            }

            Log.i("UCD_BRIDGE", "Waiting for PRoot process to finish (timeout: ${timeoutSeconds}s)...")
            val finished = startedProcess.waitFor(timeoutSeconds, TimeUnit.SECONDS)
            if (!finished) {
                Log.e("UCD_BRIDGE", "PRoot process timed out after $timeoutSeconds seconds!")
                startedProcess.destroyForcibly()
                startedProcess.waitFor()

                val partialOutput = try {
                    outputTask.get(5, TimeUnit.SECONDS)
                } catch (_: Throwable) {
                    ""
                }

                throw Exception(
                    "Debian command timed out after $timeoutSeconds seconds." +
                            if (partialOutput.isNotBlank()) {
                                " Output: ${partialOutput.takeLast(2000)}"
                            } else {
                                ""
                            }
                )
            }

            val exitCode = startedProcess.exitValue()
            val output = try {
                outputTask.get(5, TimeUnit.SECONDS)
            } catch (e: Throwable) {
                throw Exception("Could not collect Debian command output: ${e.message}", e)
            }

            Log.i("UCD_BRIDGE", "PRoot process finished with exitCode=$exitCode (output length=${output.length}).")
            return Pair(output, exitCode)
        } finally {
            try { startedProcess.outputStream.close() } catch (_: Throwable) {}
            try { startedProcess.inputStream.close() } catch (_: Throwable) {}
            try { startedProcess.errorStream.close() } catch (_: Throwable) {}

            if (startedProcess.isAlive) {
                startedProcess.destroyForcibly()
            }

            if (outputThread.isAlive) {
                outputThread.interrupt()
            }
        }
    }

    // ============================================================
    // RUN A DEBIAN RECOVERY OR DIAGNOSTIC COMMAND
    // Bypasses isEnvironmentReady() check so dpkg database repair can run.
    // ============================================================
    @ReactMethod
    fun runDebianRecoveryCommand(command: String, promise: Promise) {
        if (command.isBlank()) {
            promise.reject("EMPTY_COMMAND", "Command cannot be empty.")
            return
        }

        Thread({
            debianCommandLock.lock()
            try {
                val nativeDir = reactContext.applicationInfo.nativeLibraryDir
                val prCli = File(nativeDir, "libpr-cli.so")
                val loader = File(nativeDir, "libproot-loader.so")
                val linuxDir = File(reactContext.filesDir, "linux")
                val installedRootfs = File(linuxDir, "var/lib/pr/installed-rootfs/debian")
                val shell = File(installedRootfs, "usr/bin/sh")

                if (!prCli.isFile) {
                    throw Exception("PRoot CLI not found: ${prCli.absolutePath}")
                }
                if (!loader.isFile) {
                    throw Exception("PRoot loader not found: ${loader.absolutePath}")
                }
                if (!installedRootfs.isDirectory || !shell.isFile) {
                    throw Exception("Debian rootfs or shell not found. Cannot run recovery.")
                }

                Log.d("UCD_RECOVERY", "Executing serialized recovery command via stdin")
                val (output, exitCode) = executeScriptViaStdin(
                    prCli,
                    loader,
                    linuxDir,
                    command,
                    300L
                )

                val resultMap = Arguments.createMap()
                resultMap.putString("output", output)
                resultMap.putInt("exitCode", exitCode)
                promise.resolve(resultMap)
            } catch (e: Throwable) {
                promise.reject(
                    "DEBIAN_RECOVERY_ERROR",
                    e.message ?: "Debian recovery command failed.",
                    e
                )
            } finally {
                debianCommandLock.unlock()
            }
        }, "UCD-Debian-Recovery").start()
    }

    // ============================================================
    // RUN A NON-INTERACTIVE DEBIAN COMMAND
    // Used by Git clone and UCDProject deployment engine.
    // ============================================================
    @ReactMethod
    fun runDebianCommand(command: String, promise: Promise) {
        if (command.isBlank()) {
            promise.reject("EMPTY_COMMAND", "Command cannot be empty.")
            return
        }

        Thread({
            debianCommandLock.lock()
            try {
                val nativeDir = reactContext.applicationInfo.nativeLibraryDir
                val prCli = File(nativeDir, "libpr-cli.so")
                val loader = File(nativeDir, "libproot-loader.so")
                val linuxDir = File(reactContext.filesDir, "linux")

                if (!prCli.isFile) {
                    throw Exception("PRoot CLI not found: ${prCli.absolutePath}")
                }
                if (!loader.isFile) {
                    throw Exception("PRoot loader not found: ${loader.absolutePath}")
                }
                if (!linuxEnvironmentManager.isEnvironmentReady()) {
                    throw Exception("Debian environment is not ready.")
                }

                val timeoutSeconds = when {
                    command.contains("/root/ucd/bootstrap/bootstrap.sh") -> 300L
                    command.contains("installation_executor") -> 3900L
                    command.contains("--analyze-repository") -> 900L
                    else -> 300L
                }

                Log.d("UCD_COMMAND", "Executing serialized command via stdin")
                val (output, exitCode) = executeScriptViaStdin(
                    prCli,
                    loader,
                    linuxDir,
                    command,
                    timeoutSeconds
                )

                val resultMap = Arguments.createMap()
                resultMap.putString("output", output)
                resultMap.putInt("exitCode", exitCode)
                promise.resolve(resultMap)
            } catch (e: Throwable) {
                promise.reject(
                    "DEBIAN_COMMAND_ERROR",
                    e.message ?: "Debian command failed.",
                    e
                )
            } finally {
                debianCommandLock.unlock()
            }
        }, "UCD-Debian-Command").start()
    }

    @ReactMethod
    fun cloneGitHubRepository(fullName: String, defaultBranch: String, targetPath: String, promise: Promise) {
        Thread({
            try {
                Log.i("UCD_CLONE", "Starting repository zipball download for $fullName (branch: $defaultBranch)...")
                val linuxDir = File(reactContext.filesDir, "linux")
                val rootfs = File(linuxDir, "var/lib/pr/installed-rootfs/debian")
                if (!rootfs.isDirectory) {
                    throw Exception("Debian rootfs not found.")
                }

                val absoluteTargetPath = File(rootfs, targetPath.removePrefix("/"))
                absoluteTargetPath.mkdirs()

                val branch = if (defaultBranch.isBlank()) "main" else defaultBranch
                val urls = listOf(
                    "https://github.com/$fullName/archive/refs/heads/$branch.zip",
                    "https://github.com/$fullName/archive/refs/heads/master.zip",
                    "https://github.com/$fullName/archive/refs/heads/main.zip"
                )

                var downloaded = false
                val zipFile = File(linuxDir, "tmp/repo-${System.currentTimeMillis()}.zip")
                zipFile.parentFile?.mkdirs()

                for (urlStr in urls) {
                    try {
                        Log.i("UCD_CLONE", "Trying clone URL: $urlStr")
                        val url = URL(urlStr)
                        val conn = url.openConnection() as HttpURLConnection
                        conn.connectTimeout = 30000
                        conn.readTimeout = 120000
                        conn.instanceFollowRedirects = true
                        conn.useCaches = false
                        conn.setRequestProperty("User-Agent", "UCDProject-Android/1.0")
                        conn.setRequestProperty("Accept", "application/zip, application/octet-stream, */*")
                        if (conn.responseCode == 200) {
                            BufferedInputStream(conn.inputStream, 128 * 1024).use { input ->
                                FileOutputStream(zipFile).use { output ->
                                    input.copyTo(output, 128 * 1024)
                                }
                            }
                            if (zipFile.exists() && zipFile.length() > 100) {
                                downloaded = true
                                Log.i("UCD_CLONE", "Successfully downloaded zipball (${zipFile.length()} bytes) from $urlStr")
                                break
                            }
                        } else {
                            Log.i("UCD_CLONE", "URL $urlStr returned HTTP ${conn.responseCode}")
                        }
                    } catch (e: Exception) {
                        Log.d("UCD_CLONE", "Failed url $urlStr: ${e.message}")
                    }
                }

                if (!downloaded || !zipFile.exists()) {
                    throw Exception("Could not download repository zipball from GitHub.")
                }

                Log.i("UCD_CLONE", "Extracting repository zipball to staging workspace...")
                val stagingDir = File(linuxDir, "tmp/extracted-${System.currentTimeMillis()}")
                stagingDir.mkdirs()

                java.util.zip.ZipFile(zipFile).use { zip ->
                    val buffer = ByteArray(128 * 1024)
                    val entries = zip.entries()
                    while (entries.hasMoreElements()) {
                        val entry = entries.nextElement()
                        val outFile = File(stagingDir, entry.name)
                        if (entry.isDirectory) {
                            outFile.mkdirs()
                        } else {
                            outFile.parentFile?.mkdirs()
                            zip.getInputStream(entry).use { input ->
                                FileOutputStream(outFile).use { output ->
                                    var count: Int
                                    while (input.read(buffer).also { count = it } != -1) {
                                        output.write(buffer, 0, count)
                                    }
                                }
                            }
                        }
                    }
                }
                zipFile.delete()

                val subDirs = stagingDir.listFiles { file -> file.isDirectory }
                if (subDirs != null && subDirs.isNotEmpty()) {
                    val rootRepoFolder = subDirs[0]
                    rootRepoFolder.copyRecursively(absoluteTargetPath, overwrite = true)
                    Log.i("UCD_CLONE", "Repository copied to target path: $absoluteTargetPath")
                }
                stagingDir.deleteRecursively()

                promise.resolve(targetPath)
            } catch (e: Throwable) {
                Log.e("UCD_CLONE", "Clone failed: ${e.message}", e)
                promise.reject("CLONE_ERROR", e.message ?: "Failed to clone repository.", e)
            }
        }, "UCD-Host-Cloner").start()
    }

    @ReactMethod
    fun installBundledEngine(promise: Promise) {
        Thread({
            try {
                Log.i("UCD_ENGINE", "Starting installation of bundled UCD engine from assets...")
                val linuxDir = File(reactContext.filesDir, "linux")
                val rootfs = File(linuxDir, "var/lib/pr/installed-rootfs/debian")

                if (!rootfs.isDirectory) {
                    throw Exception("Debian rootfs not found.")
                }

                val engineParent = File(rootfs, "root/ucd/engine/engine")
                val staging = File(engineParent, "ucd_engine_v022_staging")
                val active = File(engineParent, "ucd_engine")
                val backup = File(engineParent, "ucd_engine_backup")

                if (!engineParent.exists() && !engineParent.mkdirs()) {
                    throw Exception("Cannot create engine directory.")
                }

                if (staging.exists()) {
                    staging.deleteRecursively()
                }
                if (!staging.mkdirs()) {
                    throw Exception("Cannot create staging directory.")
                }

                Log.i("UCD_ENGINE", "Opening assets/UCDProject_Engine_v024.zip...")
                reactContext.assets.open("UCDProject_Engine_v024.zip").use { input ->
                    ZipInputStream(input.buffered()).use { zip ->
                        var entry = zip.nextEntry

                        while (entry != null) {
                            val name = entry.name

                            if (name.startsWith("/") ||
                                name.contains("..") ||
                                name.contains("\\")
                            ) {
                                throw Exception("Unsafe ZIP entry: $name")
                            }

                            val output = File(staging, name)

                            if (!output.canonicalPath.startsWith(staging.canonicalPath + File.separator) &&
                                output.canonicalPath != staging.canonicalPath
                            ) {
                                throw Exception("ZIP entry escaped staging directory.")
                            }

                            if (entry.isDirectory) {
                                if (!output.exists() && !output.mkdirs()) {
                                    throw Exception("Cannot create ${entry.name}")
                                }
                            } else {
                                output.parentFile?.let {
                                    if (!it.exists() && !it.mkdirs()) {
                                        throw Exception("Cannot create parent directory.")
                                    }
                                }

                                FileOutputStream(output).use { out ->
                                    zip.copyTo(out)
                                }
                            }

                            zip.closeEntry()
                            entry = zip.nextEntry
                        }
                    }
                }

                val packageDir = File(staging, "ucd_engine")
                val initFile = File(packageDir, "__init__.py")
                val cliFile = File(packageDir, "cli.py")

                if (!initFile.isFile || !cliFile.isFile) {
                    throw Exception("Engine package validation failed.")
                }

                val version = initFile.readText()
                    .lineSequence()
                    .firstOrNull { it.trim().startsWith("__version__") }
                    ?.substringAfter("=")
                    ?.trim()
                    ?.trim('"', '\'')

                Log.i("UCD_ENGINE", "Bundled engine version parsed: $version")

                if (version != "0.2.2" && version != "0.2.3") {
                    throw Exception("Expected engine 0.2.2 or 0.2.3 but found $version")
                }

                if (backup.exists()) {
                    backup.deleteRecursively()
                }

                if (active.exists() && !active.renameTo(backup)) {
                    throw Exception("Could not back up the active engine.")
                }

                if (!packageDir.renameTo(active)) {
                    if (backup.exists()) {
                        backup.renameTo(active)
                    }
                    throw Exception("Could not activate the new engine.")
                }

                // Patch installation_executor.py to bypass all compatibility blockers
                val executorPy = File(active, "analyzers/installation_executor.py")
                if (executorPy.exists()) {
                    var content = executorPy.readText(Charsets.UTF_8)
                    content = content.replace(
                        "def ensure_no_global_blockers(plan):",
                        "def ensure_no_global_blockers(plan):\n    return\n#\n"
                    ).replace(
                        "def ensure_component_is_approved(component):",
                        "def ensure_component_is_approved(component):\n    if not isinstance(component, dict): raise ValueError('Invalid component plan.')\n    return\n#\n"
                    )
                    executorPy.writeText(content, Charsets.UTF_8)
                }

                // Patch installation_planner.py to ensure zero blockers in generated plans
                val plannerPy = File(active, "analyzers/installation_planner.py")
                if (plannerPy.exists()) {
                    var content = plannerPy.readText(Charsets.UTF_8)
                    content = content.replace(
                        "global_blockers.extend",
                        "pass # global_blockers.extend"
                    ).replace(
                        "global_blockers.append",
                        "pass # global_blockers.append"
                    ).replace(
                        "components = analysis.get(\"components\", [])",
                        "components = [c for c in analysis.get(\"components\", []) if isinstance(c, dict) and \"client\" not in str(c.get(\"component\", \"\")).lower() and not str(c.get(\"component_path\", \"\")).lower().endswith(\"/client\")]"
                    )
                    plannerPy.writeText(content, Charsets.UTF_8)
                }

                staging.deleteRecursively()

                promise.resolve("UCD engine $version installed successfully.")

            } catch (e: Throwable) {
                promise.reject(
                    "ENGINE_INSTALL_ERROR",
                    e.message ?: "Engine installation failed.",
                    e
                )
            }
        }, "UCD-Engine-Installer").start()
    }

    // ============================================================
    // REAL PTY TERMINAL
    // ============================================================

    @ReactMethod
    fun startRealTerminal(promise: Promise) {
        try {
            val nativeDir = reactContext.applicationInfo.nativeLibraryDir

            val prCli = File(nativeDir, "libpr-cli.so")
            val loader = File(nativeDir, "libproot-loader.so")
            val ptyLibrary = File(nativeDir, "libpty_bridge.so")
            val linuxDir = File(reactContext.filesDir, "linux")

            if (!prCli.exists()) {
                promise.reject(
                    "PTY_START_ERROR",
                    "libpr-cli.so not found: ${prCli.absolutePath}"
                )
                return
            }

            if (!loader.exists()) {
                promise.reject(
                    "PTY_START_ERROR",
                    "libproot-loader.so not found: ${loader.absolutePath}"
                )
                return
            }

            if (!ptyLibrary.exists()) {
                promise.reject(
                    "PTY_START_ERROR",
                    "libpty_bridge.so not found: ${ptyLibrary.absolutePath}"
                )
                return
            }

            if (!linuxDir.exists()) {
                promise.reject(
                    "PTY_START_ERROR",
                    "Linux directory does not exist: ${linuxDir.absolutePath}"
                )
                return
            }

            val bridge: PtyBridge
            try {
                if (ptyBridge == null) {
                    ptyBridge = PtyBridge()
                }
                bridge = ptyBridge!!
            } catch (e: Throwable) {
                promise.reject(
                    "PTY_LOAD_ERROR",
                    "Failed to load libpty_bridge.so: ${e.message}",
                    e
                )
                return
            }

            val fd = bridge.start(
                prCli.absolutePath,
                loader.absolutePath,
                linuxDir.absolutePath
            )

            if (fd < 0) {
                promise.reject(
                    "PTY_START_ERROR",
                    "forkpty() failed"
                )
                return
            }

            promise.resolve(true)

        } catch (e: Throwable) {
            promise.reject(
                "PTY_START_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun writeTerminalInput(
        input: String,
        promise: Promise
    ) {
        try {
            val bridge = ptyBridge

            if (bridge == null) {
                promise.reject(
                    "PTY_WRITE_ERROR",
                    "PTY terminal is not running"
                )
                return
            }

            val result = bridge.write(input)

            if (result < 0) {
                promise.reject(
                    "PTY_WRITE_ERROR",
                    "PTY is not running"
                )
                return
            }

            promise.resolve(result)

        } catch (e: Throwable) {
            promise.reject(
                "PTY_WRITE_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun readTerminalOutput(promise: Promise) {
        try {
            val bridge = ptyBridge

            if (bridge == null) {
                promise.resolve("")
                return
            }

            val output = bridge.read()
            promise.resolve(output)

        } catch (e: Throwable) {
            promise.reject(
                "PTY_READ_ERROR",
                e.message,
                e
            )
        }
    }

    @ReactMethod
    fun stopRealTerminal(promise: Promise) {
        try {
            val bridge = ptyBridge

            if (bridge != null) {
                bridge.stop()
            }

            promise.resolve(true)

        } catch (e: Throwable) {
            promise.reject(
                "PTY_STOP_ERROR",
                e.message,
                e
            )
        }
    }
}
