package guides.challenge.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.CRC32;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The guide as an app: shows the website and adds what a browser can't do or not everywhere: reading the save file again by itself, taking screenshots from the share menu, sharing pictures.
 * The website's side is public/app.js; it talks to the class Bridge below as window.CGA. Only our own address is ever shown in here, every other link opens in the browser.
 */
public class MainActivity extends Activity {
  static final String HOME = "https://challenge-guides.ds27.workers.dev/";
  /** what the website can count on; goes up with every new thing the bridge can do (also in build.sh) */
  static final int V = 1;
  static final int PICK = 1, SAVEFILE = 2, STORE = 3;
  static final long MAXSAVE = 8L << 20;

  private FrameLayout root;
  private WebView web;
  private ValueCallback<Uri[]> chooser;
  private File shot, toStore;
  private String failed;
  private final ArrayList<File> shared = new ArrayList<>();
  private final ArrayList<String> sharedTypes = new ArrayList<>();
  private int copies;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    root = new FrameLayout(this);
    setContentView(root);
    boolean night = (getResources().getConfiguration().uiMode & 48) == 32;
    bars(night ? 0xff13131b : 0xffffffff, night);
    root.setOnApplyWindowInsetsListener((v, i) -> {
      if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); v.setPadding(s.left, s.top, s.right, s.bottom); return WindowInsets.CONSUMED; }
      return v.onApplyWindowInsets(i);
    });
    if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
    make();
    String u = b == null ? null : b.getString("url");
    web.loadUrl(ours(u) ? u : HOME);
    if (b == null) take(getIntent());
  }

  private void make() {
    web = new WebView(this);
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    web.setBackgroundColor(Color.TRANSPARENT);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setTextZoom(100);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setUserAgentString(s.getUserAgentString() + " ChallengeGuides/" + V);
    web.addJavascriptInterface(new Bridge(), "CGA");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (!r.isForMainFrame() || ours(r.getUrl().toString()) && !r.getUrl().getPath().endsWith(".apk")) return false; outside(r.getUrl()); return true;
      }
      @Override public void onPageStarted(WebView v, String u, Bitmap f) { if (!u.startsWith("data:") && !u.equals("about:blank")) failed = null; }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) noNet(r.getUrl().toString()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { String u = v.getUrl(); root.removeView(v); v.destroy(); make(); web.loadUrl(ours(u) ? u : HOME); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { if (chooser != null) chooser.onReceiveValue(null); chooser = cb; return choose(p); }
    });
    web.setDownloadListener((u, a, d, m, l) -> { if (u.startsWith("https://")) outside(Uri.parse(u)); });
  }

  /** HOME ends with "/", so nothing can be put between the name and the path */
  static boolean ours(String u) { return u != null && u.startsWith(HOME); }

  /** links to other sites, and the file of a new version of this app: the reader's own browser */
  private void outside(Uri u) {
    String s = String.valueOf(u.getScheme()); if (!s.equals("https") && !s.equals("http") && !s.equals("mailto")) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { }
  }

  private void noNet(String u) {
    failed = ours(u) ? u : HOME; boolean n = (getResources().getConfiguration().uiMode & 48) == 32;
    String h = "<meta name=viewport content='width=device-width'><body style='margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:18px;text-align:center;padding:24px;box-sizing:border-box;font:17px/1.5 sans-serif;" + (n ? "background:#13131b;color:#eee" : "background:#fff;color:#222")
      + "'><div style='font-size:52px'>\uD83D\uDCE1</div><div>" + getString(R.string.nonet) + "</div><button onclick='CGA.again()' style='font:inherit;font-weight:700;border:0;border-radius:99px;padding:13px 26px;background:#4b63d8;color:#fff'>" + getString(R.string.again) + "</button>";
    web.loadDataWithBaseURL(null, h, "text/html", "utf-8", null);
  }

  /* ---------- colours of the bars at the top and bottom: those of the page ---------- */
  private void bars(int c, boolean dark) {
    root.setBackgroundColor(c); android.view.Window w = getWindow();
    if (Build.VERSION.SDK_INT < 35) { w.setStatusBarColor(c); w.setNavigationBarColor(c); }
    if (Build.VERSION.SDK_INT >= 30) { WindowInsetsController i = w.getInsetsController(); int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; if (i != null) i.setSystemBarsAppearance(dark ? 0 : m, m); if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false); }
    else w.getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  }

  private void js(String s) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(s, null); }); }

  /* ---------- back: closes what is open on the page first ---------- */
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.CGAPP&&CGAPP.back())", r -> { if ("true".equals(r)) return; if (web.canGoBack() && failed == null) web.goBack(); else moveTaskToBack(true); });
  }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("url", failed != null ? failed : web.getUrl()); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

  /* ---------- "choose a file" and "take a photo" on the page ---------- */
  private boolean choose(WebChromeClient.FileChooserParams p) {
    ArrayList<String> t = new ArrayList<>(); boolean any = false;
    for (String a : p.getAcceptTypes()) for (String x : a.split(",")) { x = x.trim(); if (x.isEmpty()) continue; if (x.contains("/")) t.add(x); else any = true; }
    if (t.isEmpty()) any = true; Intent i; shot = null;
    if (p.isCaptureEnabled() && !any) {
      boolean video = t.get(0).startsWith("video/"); shot = new File(Files.dir(this), "shot-" + System.currentTimeMillis() + (video ? ".mp4" : ".jpg"));
      i = new Intent(video ? MediaStore.ACTION_VIDEO_CAPTURE : MediaStore.ACTION_IMAGE_CAPTURE); Uri u = Files.uri(shot); i.putExtra(MediaStore.EXTRA_OUTPUT, u); i.setClipData(ClipData.newRawUri("", u)); i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      try { startActivityForResult(i, PICK); return true; } catch (ActivityNotFoundException | SecurityException e) { shot = null; }
    }
    i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(any || t.size() > 1 ? "*/*" : t.get(0)); if (!any && t.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, t.toArray(new String[0]));
    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
    try { startActivityForResult(i, PICK); return true; } catch (ActivityNotFoundException e) { chooser = null; return false; }
  }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q == PICK && chooser != null) {
      ArrayList<Uri> L = new ArrayList<>();
      if (r == RESULT_OK) { if (shot != null) { if (shot.length() > 0) L.add(Files.uri(shot)); else if (d != null && d.getData() != null) L.add(d.getData()); } else if (d != null) { ClipData c = d.getClipData(); if (c != null) for (int i = 0; i < c.getItemCount(); i++) L.add(c.getItemAt(i).getUri()); else if (d.getData() != null) L.add(d.getData()); } }
      chooser.onReceiveValue(L.isEmpty() ? null : L.toArray(new Uri[0])); chooser = null; shot = null;
    } else if (q == SAVEFILE) {
      Uri u = r == RESULT_OK && d != null ? d.getData() : null;
      if (u != null) try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (SecurityException e) { }
      js("window.CGAPP&&CGAPP.picked(" + (u == null ? "null" : JSONObject.quote(u.toString())) + ")");
    } else if (q == STORE && toStore != null) {
      File f = toStore; toStore = null; Uri u = r == RESULT_OK && d != null ? d.getData() : null; if (u == null) return;
      new Thread(() -> { boolean ok = false; try (InputStream i = new java.io.FileInputStream(f); OutputStream o = getContentResolver().openOutputStream(u, "wt")) { copy(i, o, Long.MAX_VALUE); ok = true; } catch (Exception e) { } js("window.CGAPP&&CGAPP.stored(" + ok + ")"); }).start();
    }
  }

  static long copy(InputStream i, OutputStream o, long max) throws java.io.IOException { byte[] b = new byte[65536]; long n = 0; int k; while ((k = i.read(b)) > 0) { n += k; if (n > max) throw new java.io.IOException("too big"); o.write(b, 0, k); } return n; }

  /* ---------- pictures and videos from the share menu ---------- */
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); }

  @SuppressWarnings("deprecation")
  private void take(Intent i) {
    if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return; ArrayList<Uri> L = new ArrayList<>();
    if (Intent.ACTION_SEND.equals(i.getAction())) { Object u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u instanceof Uri) L.add((Uri) u); }
    else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { List<?> A = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (A != null) for (Object u : A) if (u instanceof Uri) L.add((Uri) u); }
    if (L.isEmpty()) return; final int no; synchronized (shared) { no = ++copies; }
    new Thread(() -> {
      ArrayList<File> F = new ArrayList<>(); ArrayList<String> T = new ArrayList<>(); File dir = new File(getCacheDir(), "in"); dir.mkdirs(); int n = 0;
      for (Uri u : L) {
        /* only what another app hands over, never a path into this app's own files */
        if (!"content".equals(u.getScheme()) || String.valueOf(u.getAuthority()).endsWith("guides.challenge.app.files") || n >= 20) continue;
        String t = getContentResolver().getType(u); if (t == null || !t.startsWith("image/") && !t.startsWith("video/")) continue; File f = new File(dir, no + "-" + n);
        try (InputStream x = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(f)) { copy(x, o, 400L << 20); F.add(f); T.add(t); n++; } catch (Exception e) { f.delete(); }
      }
      if (F.isEmpty()) return;
      synchronized (shared) { if (no != copies) { for (File f : F) f.delete(); return; } for (File f : shared) f.delete(); shared.clear(); sharedTypes.clear(); shared.addAll(F); sharedTypes.addAll(T); }
      js("window.CGAPP&&CGAPP.shared()");
    }).start();
  }

  /* ---------- the save file of the emulator ---------- */
  private JSONObject stat(Uri u) throws Exception {
    JSONObject o = new JSONObject(); if (!"content".equals(u.getScheme())) throw new SecurityException();
    try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
      if (c == null || !c.moveToFirst()) throw new java.io.FileNotFoundException(); int n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME), t = c.getColumnIndex(DocumentsContract.Document.COLUMN_LAST_MODIFIED), s = c.getColumnIndex(OpenableColumns.SIZE);
      o.put("n", n < 0 ? "save" : c.getString(n)).put("t", t < 0 ? 0 : c.getLong(t)).put("s", s < 0 ? 0 : c.getLong(s));
    }
    return o;
  }
  private byte[] bytes(Uri u) throws Exception { ByteArrayOutputStream o = new ByteArrayOutputStream(); try (InputStream i = getContentResolver().openInputStream(u)) { copy(i, o, MAXSAVE); } return o.toByteArray(); }
  /** the app may only read documents the reader has picked for it in here */
  private Uri picked(String s) throws SecurityException { Uri u = Uri.parse(s); for (android.content.UriPermission p : getContentResolver().getPersistedUriPermissions()) if (p.isReadPermission() && p.getUri().equals(u)) return u; throw new SecurityException(); }

  /** window.CGA. Everything here runs on a thread of its own, so nothing on the screen waits for it */
  class Bridge {
    private final ArrayList<File> made = new ArrayList<>();

    @JavascriptInterface public int v() { return V; }
    @JavascriptInterface public void again() { runOnUiThread(() -> web.loadUrl(failed != null ? failed : HOME)); }
    @JavascriptInterface public void bar(int rgb, boolean dark) { runOnUiThread(() -> bars(0xff000000 | rgb, dark)); }

    /** the page in the reader's own browser */
    @JavascriptInterface public void open(String u) { runOnUiThread(() -> outside(Uri.parse(u))); }

    /* shared pictures: [{t: type, s: size}], read in pieces */
    @JavascriptInterface public String shared() { JSONArray a = new JSONArray(); synchronized (shared) { try { for (int i = 0; i < shared.size(); i++) a.put(new JSONObject().put("t", sharedTypes.get(i)).put("s", shared.get(i).length())); } catch (Exception e) { } } return a.toString(); }
    @JavascriptInterface public String read(int i, int off, int len) {
      File f; synchronized (shared) { if (i < 0 || i >= shared.size()) return ""; f = shared.get(i); }
      try (RandomAccessFile r = new RandomAccessFile(f, "r")) { byte[] b = new byte[(int) Math.max(0, Math.min(Math.min(len, 1 << 21), r.length() - off))]; r.seek(off); r.readFully(b); return Base64.encodeToString(b, Base64.NO_WRAP); } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void sharedDone() { synchronized (shared) { for (File f : shared) f.delete(); shared.clear(); sharedTypes.clear(); } }

    /* a file made on the page: begin, add pieces, then share it or keep it. A few old ones stay for apps that are still reading */
    @JavascriptInterface public int fileNew(String name) { File[] O = Files.dir(MainActivity.this).listFiles(); if (O != null) for (File f : O) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete(); File f = new File(Files.dir(MainActivity.this), Files.clean(name)); f.delete(); made.add(f); return made.size() - 1; }
    @JavascriptInterface public boolean fileAdd(int id, String b64) { try (FileOutputStream o = new FileOutputStream(made.get(id), true)) { o.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; } }
    @JavascriptInterface public void fileKeep(int id) {
      File f = made.get(id); runOnUiThread(() -> { toStore = f; try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(Files.type(f.getName())).putExtra(Intent.EXTRA_TITLE, f.getName()), STORE); } catch (ActivityNotFoundException e) { toStore = null; } });
    }
    /** ids: files as "0,1", or "" for text alone */
    @JavascriptInterface public void share(String ids, String text) {
      ArrayList<Uri> L = new ArrayList<>(); String t = null; for (String s : ids.split(",")) if (!s.isEmpty()) { File f = made.get(Integer.parseInt(s)); L.add(Files.uri(f)); t = Files.type(f.getName()); }
      Intent i = new Intent(L.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(L.isEmpty() ? "text/plain" : t); if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
      if (L.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, L); else if (L.size() == 1) i.putExtra(Intent.EXTRA_STREAM, L.get(0));
      if (!L.isEmpty()) { ClipData c = ClipData.newRawUri("", L.get(0)); for (int k = 1; k < L.size(); k++) c.addItem(new ClipData.Item(L.get(k))); i.setClipData(c); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); }
      runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
    }

    /* the save file: pick it once (the answer goes to CGAPP.picked), then look at it and read it whenever the page wants */
    @JavascriptInterface public void pick() { runOnUiThread(() -> { try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), SAVEFILE); } catch (ActivityNotFoundException e) { js("window.CGAPP&&CGAPP.picked(null)"); } }); }
    /** {n: name, t: when it was changed, s: size}; "" = it is gone. Some places don't tell the time: then a checksum stands in for it */
    @JavascriptInterface public String svStat(String s) { try { Uri u = picked(s); JSONObject o = stat(u); if (o.getLong("t") <= 0) { CRC32 c = new CRC32(); c.update(bytes(u)); o.put("t", 1 + c.getValue()); } return o.toString(); } catch (Exception e) { return ""; } }
    @JavascriptInterface public String svRead(String s) { try { return Base64.encodeToString(bytes(picked(s)), Base64.NO_WRAP); } catch (Exception e) { return ""; } }
    @JavascriptInterface public void svDrop(String s) { try { getContentResolver().releasePersistableUriPermission(Uri.parse(s), Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception e) { } }
  }
}
