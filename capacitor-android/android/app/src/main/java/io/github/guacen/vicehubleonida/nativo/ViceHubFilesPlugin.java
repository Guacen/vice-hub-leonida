package io.github.guacen.vicehubleonida.nativo;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * «Guardar copia» de la app nativa: el WebView de Android no descarga archivos, así que la copia
 * de seguridad del progreso se guarda con el selector de archivos del sistema (Storage Access
 * Framework). El usuario elige dónde; no hace falta ningún permiso ni librería de terceros.
 * JS: Capacitor.nativePromise('ViceHubFiles', 'save', { name, data }) → { saved: true|false }
 */
@CapacitorPlugin(name = "ViceHubFiles")
public class ViceHubFilesPlugin extends Plugin {

    private static final int MAX_CHARS = 512 * 1024;

    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.length() > MAX_CHARS) {
            call.reject("Copia vacía o demasiado grande");
            return;
        }
        String name = call.getString("name", "vicehub-progreso.json");
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, name.replaceAll("[^A-Za-z0-9._-]", "_"));
        startActivityForResult(call, intent, "saveResult");
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent back = result.getData();
        Uri uri = back != null ? back.getData() : null;
        JSObject ret = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            ret.put("saved", false); // el usuario canceló
            call.resolve(ret);
            return;
        }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "w")) {
            if (out == null) {
                throw new IOException("Sin acceso al archivo");
            }
            out.write(call.getString("data", "").getBytes(StandardCharsets.UTF_8));
            ret.put("saved", true);
            call.resolve(ret);
        } catch (IOException | SecurityException e) {
            call.reject("No se pudo guardar la copia", e);
        }
    }
}
