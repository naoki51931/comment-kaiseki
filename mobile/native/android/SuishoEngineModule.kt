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
    @ReactMethod fun importEvaluation(uri: String, promise: Promise) {
        worker.execute {
            val dir = File(context.filesDir, "eval")
            val tmp = File(dir, "nn.bin.tmp")
            try {
                check(process == null) { "解析中は評価関数を変更できません" }
                dir.mkdirs()
                val source = android.net.Uri.parse(uri)
                val input = context.contentResolver.openInputStream(source)
                    ?: error("評価関数を開けません")
                input.use { stream ->
                    tmp.outputStream().use { out ->
                        val buffer = ByteArray(65536)
                        var total = 0L
                        while (true) {
                            val n = stream.read(buffer)
                            if (n < 0) break
                            total += n
                            check(total <= 64217066L) { "評価関数のサイズが違います" }
                            out.write(buffer, 0, n)
                        }
                        check(total == 64217066L) { "評価関数のサイズが違います" }
                    }
                }
                check(tmp.renameTo(File(dir, "nn.bin"))) { "評価関数を保存できません" }
                promise.resolve(null)
            } catch (e: Exception) {
                tmp.delete()
                promise.reject("EVAL_IMPORT", e)
            }
        }
    }
    private fun ensureEvaluation(): File {
        val dir = File(context.filesDir, "eval")
        val eval = File(dir, "nn.bin")
        if (!eval.isFile || eval.length() != 64217066L) {
            dir.mkdirs()
            val tmp = File(dir, "nn.bin.bundle.tmp")
            try {
                context.assets.open("eval/nn.bin").use { input ->
                    tmp.outputStream().use { output -> input.copyTo(output) }
                }
                check(tmp.length() == 64217066L) { "同梱評価関数のサイズが違います" }
                check(tmp.renameTo(eval)) { "同梱評価関数を保存できません" }
            } finally { tmp.delete() }
        }
        val options = File(dir, "eval_options.txt")
        if (!options.isFile) options.writeText("FV_SCALE = 24\n")
        return eval
    }
    @ReactMethod fun isReady(promise: Promise) {
        worker.execute {
            try {
                val executable = File(context.applicationInfo.nativeLibraryDir, "libyaneuraou.so")
                val eval = ensureEvaluation()
                promise.resolve(executable.canExecute() && eval.isFile && eval.length() == 64217066L)
            } catch (e: Exception) { promise.reject("ENGINE_CHECK", e) }
        }
    }
    @ReactMethod fun start(promise: Promise) {
        worker.execute {
            try {
                check(process == null) { "解析エンジンは既に起動しています" }
                val executable = File(context.applicationInfo.nativeLibraryDir, "libyaneuraou.so")
                val eval = ensureEvaluation()
                check(executable.canExecute()) { "解析エンジンが見つかりません。最新版のアプリをインストールしてください。" }
                check(eval.isFile && eval.length() == 64217066L) { "水匠5の評価関数が未導入、または破損しています。「水匠5 評価関数を選択」から解凍済みの nn.bin を選択してください。" }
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
