package io.github.guacen.vicehubleonida.nativo;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Edge-to-edge: los insets los gestiona el plugin SystemBars de Capacitor
        // (estilo DARK = íconos claros sobre el fondo oscuro, ver capacitor.config.json).
        EdgeToEdge.enable(this);
    }
}
