package com.kunmusliman.app;

import android.app.Application;
import android.content.res.Configuration;

/** Follow a theme change even when our activity isn't currently displayed. */
public final class KunApplication extends Application {
    private int night;
    @Override public void onCreate() {
        super.onCreate();
        night = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
    }
    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        int next = config.uiMode & Configuration.UI_MODE_NIGHT_MASK;
        if (night != next) {
            night = next;
            KunWidgets.refresh(this);
        }
    }
}
