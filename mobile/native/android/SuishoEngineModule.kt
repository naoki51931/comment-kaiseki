package com.kifucommentlab.mobile

import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.BufferedWriter
import java.util.concurrent.Executors

class SuishoEngineModule(private val context: ReactApplicationContext): ReactContextBaseJavaModule(context) {
    private val worker = Executors.newSingleThreadExecutor()
    private var process: Process? = null
    private var writer: BufferedWriter? = null
    override fun getName() = "SuishoEngine"
    @ReactMethod fun addListener(name: String) {}
    @ReactMethod fun removeListeners(count: Int) {}
    @ReactMethod fun start(promise: Promise) {
        worker.execute {
            try {
                check(process == null) { "Engine already started" }
                val executable = File(context.applicationInfo.nativeLibraryDir, "libyaneuraou.so")
                val eval = File(context.filesDir, "eval/nn.bin")
                check(executable.canExecute()) { "Engine binary unavailable" }
                check(eval.isFile && eval.length() == 64217066L) { "Suisho5 evaluation file unavailable" }
                val p = ProcessBuilder(executable.absolutePath).directory(context.filesDir).redirectErrorStream(true).start()
                process = p
                writer = p.outputStream.bufferedWriter()
                Thread {
                    try {
                        p.inputStream.bufferedReader().useLines { lines ->
                            lines.forEach { line ->
                                context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("SuishoLine", line)
                            }
                        }
                    } catch (_: Exception) {}
                }.apply { isDaemon = true; start() }
                promise.resolve(null)
            } catch (e: Exception) { promise.reject("ENGINE_START", e) }
        }
    }
    @ReactMethod fun send(command: String) {
        worker.execute {
            try {
                require(!command.contains('\n') && !command.contains('\r'))
                writer?.apply { write(command); newLine(); flush() }
            } catch (_: Exception) {}
        }
    }
    @ReactMethod fun stop(promise: Promise) {
        worker.execute {
            try { process?.destroy(); writer?.close(); promise.resolve(null) }
            catch (e: Exception) { promise.reject("ENGINE_STOP", e) }
            finally { process = null; writer = null }
        }
    }
}
