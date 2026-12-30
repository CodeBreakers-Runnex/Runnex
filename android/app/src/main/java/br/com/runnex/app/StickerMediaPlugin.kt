package br.com.runnex.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.core.content.FileProvider
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File

/** Salva o adesivo na galeria e copia a imagem para colar em outro app. */
@CapacitorPlugin(name = "StickerMedia")
class StickerMediaPlugin : Plugin() {
    @PluginMethod
    fun saveImage(call: PluginCall) {
        // Antes do Android 10 salvar na galeria exige permissao de
        // armazenamento; ali o app orienta a usar o Compartilhar.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.unavailable("Salvar na galeria exige Android 10 ou mais novo.")
            return
        }
        try {
            val (bytes, name) = image(call)
            val resolver = context.contentResolver
            val values = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, name)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Runnex")
                put(MediaStore.Images.Media.IS_PENDING, 1)
            }
            val uri = checkNotNull(resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values))
            try {
                checkNotNull(resolver.openOutputStream(uri)).use { it.write(bytes) }
                values.clear()
                values.put(MediaStore.Images.Media.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } catch (error: Exception) {
                resolver.delete(uri, null, null)
                throw error
            }
            call.resolve()
        } catch (error: Exception) {
            call.reject("Nao foi possivel salvar a imagem.", error)
        }
    }

    @PluginMethod
    fun copyImage(call: PluginCall) {
        try {
            val (bytes, name) = image(call)
            val folder = File(context.cacheDir, "stickers").apply { mkdirs() }
            // So a ultima copia importa: evita acumular imagens no cache.
            folder.listFiles()?.forEach { it.delete() }
            val file = File(folder, name).apply { writeBytes(bytes) }
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newUri(context.contentResolver, "Adesivo do Runnex", uri))
            call.resolve()
        } catch (error: Exception) {
            call.reject("Nao foi possivel copiar a imagem.", error)
        }
    }

    private fun image(call: PluginCall): Pair<ByteArray, String> {
        val data = requireNotNull(call.getString("data")) { "data ausente" }
        // File(...).name descarta qualquer caminho que venha no nome.
        val name = File(requireNotNull(call.getString("fileName")) { "fileName ausente" }).name
        return Base64.decode(data, Base64.DEFAULT) to name
    }
}
