package guides.challenge.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.projection.MediaProjectionConfig;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;

/** Asks Android for what the button over the game needs, one after the other: showing something over other apps (once), looking at the screen (every time it is switched on). Nothing of it can be seen but Android's own questions. */
public class Ask extends Activity {
  /** again = the button is already there, Android only wants to be asked anew before the next look */
  static void open(Context c, String url, boolean again) { c.startActivity(new Intent(c, Ask.class).putExtra("url", url).putExtra("again", again).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION)); }

  /** when it was really shown last: some phones quietly don't open it from over a game */
  static long at;

  @Override protected void onCreate(Bundle b) { super.onCreate(b); at = System.currentTimeMillis(); if (b == null) go(); }

  private void go() {
    if (Settings.canDrawOverlays(this)) { look(); return; }
    try { startActivityForResult(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())), 1); } catch (Exception e) { end("no"); }
  }

  private void look() {
    MediaProjectionManager m = getSystemService(MediaProjectionManager.class);
    try { startActivityForResult(Build.VERSION.SDK_INT >= 34 ? m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay()) : m.createScreenCaptureIntent(), 2); } catch (Exception e) { end("err"); }
  }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    /* the settings page always answers "cancelled", and some phones need a moment until the switch counts */
    if (q == 1) getWindow().getDecorView().postDelayed(() -> { if (Settings.canDrawOverlays(this)) look(); else end("no"); }, 350);
    else if (r != RESULT_OK || d == null) end("x");
    else { boolean again = getIntent().getBooleanExtra("again", false); FloatButton.due = true; try { startForegroundService(new Intent(this, FloatButton.class).putExtra("data", d).putExtra("url", getIntent().getStringExtra("url")).putExtra("again", again)); } catch (Exception e) { FloatButton.due = false; end("err"); return; } end("ok"); }
  }

  /** ok, no = may not be shown over other apps, x = no look at the screen, err */
  private void end(String s) { if (!getIntent().getBooleanExtra("again", false)) MainActivity.tell("window.CGAPP&&CGAPP.floated('" + s + "')"); finish(); overridePendingTransition(0, 0); }
}
