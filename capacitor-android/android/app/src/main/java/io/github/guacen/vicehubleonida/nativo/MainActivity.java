package io.github.guacen.vicehubleonida.nativo;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * Botón/gesto «Atrás»: antes de salir de la app, la web cierra lo que esté abierto
     * (ficha, ventana, buscador) o vuelve al mapa. Solo si no había nada que cerrar
     * se aplica el comportamiento normal de Android (enviar la app al fondo).
     */
    private static final String JS_BACK =
        "(function(){try{return !!(window.ViceHub&&window.ViceHub.back&&window.ViceHub.back());}catch(e){return false;}})()";

    private final OnBackPressedCallback backCallback = new OnBackPressedCallback(true) {
        @Override
        public void handleOnBackPressed() {
            WebView web = getBridge() != null ? getBridge().getWebView() : null;
            if (web == null) {
                systemBack();
                return;
            }
            web.evaluateJavascript(JS_BACK, handled -> {
                if (!"true".equals(handled)) {
                    systemBack();
                }
            });
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin propio (antes de crear el puente): guardar la copia de seguridad del progreso.
        registerPlugin(ViceHubFilesPlugin.class);
        super.onCreate(savedInstanceState);
        // Edge-to-edge: la web dibuja detrás de las barras y respeta las zonas seguras
        // (los insets los gestiona el plugin SystemBars de Capacitor, ver capacitor.config.json).
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(this, backCallback);
        hideNavigationBar();
    }

    @Override
    public void onResume() {
        super.onResume();
        // El plugin SystemBars deja en cola, al cargar, una orden que vuelve a mostrar las barras:
        // se oculta de nuevo después de esa orden.
        getWindow().getDecorView().post(this::hideNavigationBar);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // Tras un diálogo del sistema, el teclado o volver de otra app, Android puede reponer la barra.
        if (hasFocus) {
            hideNavigationBar();
        }
    }

    /**
     * Modo inmersivo solo para la barra de navegación (botones o píldora de gestos):
     * deslizar desde el borde inferior la muestra unos segundos, superpuesta y sin mover
     * el contenido, y vuelve a ocultarse sola. La barra de estado (hora, batería) se mantiene.
     */
    private void hideNavigationBar() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.navigationBars());
    }

    /** Comportamiento estándar de «Atrás» (en Android 12+ manda la app al fondo sin cerrarla). */
    private void systemBack() {
        backCallback.setEnabled(false);
        getOnBackPressedDispatcher().onBackPressed();
        backCallback.setEnabled(true);
    }
}
