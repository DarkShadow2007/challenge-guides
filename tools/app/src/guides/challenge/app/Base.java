package guides.challenge.app;

import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.zip.CRC32;
import org.json.JSONObject;

/** What window.CGA can do everywhere, in the app and in the small window over the game: the version, the save file of the emulator and the phone's voices. */
class Base {
  static final long MAXSAVE = 8L << 20;
  private final Context c;
  final Speech speech;
  Base(Context c, Speech.Js js) { this.c = c; speech = new Speech(c, js); }

  private JSONObject stat(Uri u) throws Exception {
    JSONObject o = new JSONObject(); if (!"content".equals(u.getScheme())) throw new SecurityException();
    try (Cursor q = c.getContentResolver().query(u, null, null, null, null)) {
      if (q == null || !q.moveToFirst()) throw new java.io.FileNotFoundException(); int n = q.getColumnIndex(OpenableColumns.DISPLAY_NAME), t = q.getColumnIndex(DocumentsContract.Document.COLUMN_LAST_MODIFIED), s = q.getColumnIndex(OpenableColumns.SIZE);
      o.put("n", n < 0 ? "save" : q.getString(n)).put("t", t < 0 ? 0 : q.getLong(t)).put("s", s < 0 ? 0 : q.getLong(s));
    }
    return o;
  }
  private byte[] bytes(Uri u) throws Exception { ByteArrayOutputStream o = new ByteArrayOutputStream(); try (InputStream i = c.getContentResolver().openInputStream(u)) { MainActivity.copy(i, o, MAXSAVE); } return o.toByteArray(); }
  /** the app may only read documents the reader has picked for it in here */
  private Uri picked(String s) throws SecurityException { Uri u = Uri.parse(s); for (android.content.UriPermission p : c.getContentResolver().getPersistedUriPermissions()) if (p.isReadPermission() && p.getUri().equals(u)) return u; throw new SecurityException(); }

  /** the phone's own voices (Speech.java) */
  @JavascriptInterface public String voices() { return speech.list(); }
  @JavascriptInterface public void speak(String id, String x, String lang, String name, float rate) { speech.say(id, x, lang, name, rate); }
  @JavascriptInterface public void hush() { speech.hush(); }

  @JavascriptInterface public int v() { return MainActivity.V; }
  /** {n: name, t: when it was changed, s: size}; "" = it is gone. Some places don't tell the time: then a checksum stands in for it */
  @JavascriptInterface public String svStat(String s) { try { Uri u = picked(s); JSONObject o = stat(u); if (o.getLong("t") <= 0) { CRC32 k = new CRC32(); k.update(bytes(u)); o.put("t", 1 + k.getValue()); } return o.toString(); } catch (Exception e) { return ""; } }
  @JavascriptInterface public String svRead(String s) { try { return Base64.encodeToString(bytes(picked(s)), Base64.NO_WRAP); } catch (Exception e) { return ""; } }
  @JavascriptInterface public void svDrop(String s) { try { c.getContentResolver().releasePersistableUriPermission(Uri.parse(s), Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception e) { } }
}
