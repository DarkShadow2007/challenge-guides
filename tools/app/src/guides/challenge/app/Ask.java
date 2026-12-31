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

  /** the microphone, asked for the first time somebody wants to ask out loud */
  static void mic(Context c) { c.startActivity(new Intent(c, Ask.class).setAction("mic").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION)); }
  /** Android's list of apps to share this file with */
  static void share(Context c, java.io.File f) { c.startActivity(new Intent(c, Ask.class).setAction("share").putExtra("file", f.getName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION)); }

  /** when it was really shown last: some phones quietly don't open it from over a game */
  static long at;

  @Override protected void onCreate(Bundle b) { super.onCreate(b); at = System.currentTimeMillis(); if (b == null) begin(); }
  /** still open from before */
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); at = System.currentTimeMillis(); if (i.getAction() != null) { setIntent(i); begin(); } }

  private void begin() {
    String a = getIntent().getAction(); if ("mic".equals(a)) { if (Listen.may(this)) heard(); else requestPermissions(new String[] {android.Manifest.permission.RECORD_AUDIO}, 3); return; }
    if ("share".equals(a)) { android.net.Uri u = Files.uri(new java.io.File(Files.dir(this), Files.clean(getIntent().getStringExtra("file")))); Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri("", u)); try { startActivity(Intent.createChooser(i, null).putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new android.content.ComponentName[] {new android.content.ComponentName(this, MainActivity.class)})); } catch (Exception e) { } finish(); return; }
    go();
  }
  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { if (q == 3) heard(); }
  /** the service may only use the microphone if it is told so while something of this app is in front: now */
  private void heard() { if (FloatButton.me != null) try { startForegroundService(new Intent(this, FloatButton.class).setAction("mic")); } catch (Exception e) { } getWindow().getDecorView().postDelayed(() -> { finish(); overridePendingTransition(0, 0); }, 150); }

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
