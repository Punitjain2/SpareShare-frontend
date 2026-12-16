package com.ucdproject.native

class PtyBridge {

    companion object {
        init {
            System.loadLibrary("pty_bridge")
        }
    }

    external fun start(
        prCliPath: String,
        loaderPath: String,
        linuxDir: String
    ): Int

    external fun read(): String

    external fun write(input: String): Int

    external fun stop()
}