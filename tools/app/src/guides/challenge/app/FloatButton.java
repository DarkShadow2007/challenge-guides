package guides.challenge.app;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Base64;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.ByteBuffer;

/**
 * The ⚔️ button over the game. A tap takes one picture of the screen and hands it to the guide's own page, which runs in a small window over the game (../../../../public/float.js draws what is in it).
 * Without Live it looks only when it is tapped: between two taps the screen isn't connected to anything (setSurface(null)). The picture stays in the memory of this phone until the page has it, is never stored and never sent.
 * "Live" (switched on by the reader): then it looks about twice a second, but only at the dots of the game (256 x 384 colours, live()), and only passes them to the page when they have changed.
 * A long press on the button (or 🎤 in the window) listens to one spoken question, see Listen.java.
 * It never touches the game: the windows don't take the focus, and every tap next to them goes to the game.
 */
public class FloatButton extends Service {
  static FloatButton me;
  /** switched on, Android just hasn't started it yet */
  static boolean due;

  private final Handler main = new Handler(Looper.getMainLooper());
  private Context ctx;
  private WindowManager wm;
  private SharedPreferences keep;
  private TextView bub, bin;
  private WindowManager.LayoutParams bp, pp;
  private FrameLayout panel;
  private ProgressBar wheel;
  private WebView web;
  private String url;
  private MediaProjection proj;
  private VirtualDisplay vd;
  private ImageReader reader;
  private int w, h;
  private volatile boolean busy, open;
  private boolean ready; private long folded;
  private int tall;
  private volatile byte[] shot;
  private boolean locked;
  /* Live */
  private volatile boolean live;
  private boolean wantLive, full, resume;
  private volatile int[] lx, ly;
  private volatile int lw, lh;
  private volatile byte[] dots;
  private volatile boolean told;
  /** how long between two looks (ms): short in battle, the page says so */
  private volatile int gap = 420;
  private byte[] last;
  private android.os.HandlerThread eye;
  private Handler eyes;
  private TextView cap;
  private WindowManager.LayoutParams cp;
  private Bridge bridge;

  @Override public IBinder onBind(Intent i) { return null; }
  private int dp(float x) { return Math.round(x * ctx.getResources().getDisplayMetrics().density); }

  @Override public void onCreate() {
    super.onCreate(); me = this; ctx = this; keep = getSharedPreferences("float", MODE_PRIVATE);
    if (Build.VERSION.SDK_INT >= 30) { Display d = getSystemService(DisplayManager.class).getDisplay(Display.DEFAULT_DISPLAY); ctx = createDisplayContext(d).createWindowContext(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, null); }
    ctx = new android.view.ContextThemeWrapper(ctx, R.style.App); wm = (WindowManager) ctx.getSystemService(WINDOW_SERVICE);
  }

  @SuppressWarnings("deprecation")
  @Override public int onStartCommand(Intent i, int f, int id) {
    due = false;
    if (i == null || "stop".equals(i.getAction())) { stopSelf(); return START_NOT_STICKY; }
    NotificationManager n = getSystemService(NotificationManager.class); NotificationChannel c = new NotificationChannel("float", getString(R.string.fl), NotificationManager.IMPORTANCE_LOW); c.setShowBadge(false); n.createNotificationChannel(c);
    PendingIntent off = PendingIntent.getService(this, 1, new Intent(this, FloatButton.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
    Notification note = new Notification.Builder(this, "float").setSmallIcon(R.drawable.icon_mono).setContentTitle(getString(R.string.fl)).setOngoing(true).addAction(new Notification.Action.Builder(null, getString(R.string.off), off).build()).build();
    boolean mic = "mic".equals(i.getAction()); front(note, mic); if (mic) { if (bub == null) { stopSelf(); return START_NOT_STICKY; } if (Listen.may(this)) mic(); else page("FLO.mic&&FLO.mic(1)"); return START_NOT_STICKY; }
    Intent d = i.getParcelableExtra("data"); String u = i.getStringExtra("url");
    try { look(getSystemService(MediaProjectionManager.class).getMediaProjection(android.app.Activity.RESULT_OK, d)); } catch (Exception e) { blind(); }
    if (MainActivity.ours(u) && !u.equals(url)) { url = u; if (panel != null) { drop(); } }
    try { if (panel == null) window(); if (bub == null) button(); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
    if (i.getBooleanExtra("again", false)) main.postDelayed(() -> { if (resume && !live) { resume = false; live(); } else if (live && web != null) web.evaluateJavascript("FLO.turned()", null); else shoot(); }, 500);
    return START_NOT_STICKY;
  }

  /** Android wants to know what the service does: looks at the screen, and listens once the microphone was allowed */
  private void front(Notification n, boolean again) {
    if (Build.VERSION.SDK_INT < 29) { startForeground(7, n); return; } int p = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION, m = Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0;
    /* without a look at the screen (locked meanwhile) only the microphone is left */
    for (int t : Listen.may(this) && m != 0 ? again && proj == null ? new int[] {m, p} : new int[] {p | m, p} : new int[] {p}) try { startForeground(7, n, t); return; } catch (Exception e) { }
  }
  /* ---------- asked out loud: the button held down, or 🎤 in the window ---------- */
  private Listen ear; private boolean wantMic;
  private void page(String x) { if (web != null && ready) web.evaluateJavascript(x, null); }
  /** the page says that it listens and calls listen() */
  private void mic() { if (panel == null) window(); wantMic = true; hand(); }
  private void listen(String l) {
    if (ear != null) ear.stop(); if (l.isEmpty()) return; if (!Listen.can(this)) { page("FLO.heard({e:'off'})"); return; }
    if (!Listen.may(this)) {
      long t = System.currentTimeMillis(); page("FLO.heard({e:''})"); try { Ask.mic(this); } catch (Exception e) { }
      main.postDelayed(() -> { if (Ask.at < t) { keep.edit().putBoolean("mic", true).apply(); page("FLO.heard({e:'app'})"); } }, 1500); return;
    }
    if (ear == null) ear = new Listen(this, this::page); ear.start(l);
  }

  @Override public void onDestroy() {
    me = null; if (ear != null) ear.stop(); main.removeCallbacksAndMessages(null); stopLive(); drop(); if (cap != null) wm.removeView(cap); cap = null; if (bub != null) wm.removeView(bub); if (bin != null) wm.removeView(bin); bub = bin = null; blind();
    MainActivity.tell("window.CGAPP&&CGAPP.floated('off')"); super.onDestroy();
  }

  /* ---------- the screen: connected only for the moment of a look ---------- */
  @SuppressWarnings("deprecation")
  private Point size() { Point p = new Point(); if (Build.VERSION.SDK_INT >= 30) { android.graphics.Rect r = wm.getMaximumWindowMetrics().getBounds(); p.set(r.width(), r.height()); } else wm.getDefaultDisplay().getRealSize(p); return p; }

  private void look(MediaProjection p) {
    blind(); proj = p; Point s = size(); w = s.x; h = s.y;
    p.registerCallback(new MediaProjection.Callback() { @Override public void onStop() { if (proj == p) { proj = null; boolean l = live; if (l) resume = true; stopLive(); blind(); if (l && web != null) web.evaluateJavascript("window.FLO&&FLO.over()", null); } } }, main);
    vd = p.createVirtualDisplay("guide", w, h, ctx.getResources().getDisplayMetrics().densityDpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, null, null, main);
  }
  private void blind() { if (vd != null) vd.release(); vd = null; synchronized (this) { if (reader != null) reader.close(); reader = null; } MediaProjection p = proj; proj = null; if (p != null) p.stop(); }

  private void anew() {
    long t = System.currentTimeMillis(); try { Ask.open(this, url, true); } catch (Exception e) { }
    main.postDelayed(() -> { if (Ask.at < t && bub != null) { if (panel == null) window(); show(true); locked = true; hand(); } }, 1800);
  }
  private void shoot() {
    if (busy || bub == null) return;
    /* the phone was locked or somebody stopped it at the top of the screen: Android wants to be asked again */
    if (vd == null) { anew(); return; }
    busy = true; bub.setVisibility(View.INVISIBLE); if (panel != null) panel.setVisibility(View.GONE); if (web != null) web.evaluateJavascript("window.FLO&&FLO.hush()", null);
    main.postDelayed(() -> { try {
      connect(); main.postDelayed(() -> grab(0), 160);
    } catch (Exception e) { got(null); } }, 160);
  }
  /** a fresh connection: the next picture is one of right now, even if nothing moves on the screen */
  private synchronized void connect() {
    Point s = size(); if (reader == null || s.x != w || s.y != h) { w = s.x; h = s.y; vd.setSurface(null); if (reader != null) reader.close(); reader = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 2); vd.resize(w, h, ctx.getResources().getDisplayMetrics().densityDpi); } else vd.setSurface(null);
    Image old = reader.acquireLatestImage(); if (old != null) old.close(); vd.setSurface(reader.getSurface());
  }
  private void rest() { if (vd != null && !live) try { vd.setSurface(null); } catch (Exception x) { } }
  private void grab(int n) {
    try {
      Image i = reader == null ? null : reader.acquireLatestImage(); if (i == null) { if (n > 30 || reader == null) { rest(); got(null); } else main.postDelayed(() -> grab(n + 1), 100); return; }
      rest(); Image.Plane p = i.getPlanes()[0]; ByteBuffer b = p.getBuffer(); int row = p.getRowStride() / p.getPixelStride(); Bitmap m = Bitmap.createBitmap(row, i.getHeight(), Bitmap.Config.ARGB_8888); m.copyPixelsFromBuffer(b); i.close(); got(row == w ? m : Bitmap.createBitmap(m, 0, 0, w, m.getHeight()));
    } catch (Exception e) { rest(); got(null); }
  }
  private void got(Bitmap m) {
    busy = false; if (bub == null) return; bub.setVisibility(View.VISIBLE); if (panel == null) window(); shot = null; if (full && !live) { full = false; return; } if (!full) show(true);
    new Thread(() -> { byte[] a = new byte[0]; if (m != null) { ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 21); m.setHasAlpha(false); m.compress(Bitmap.CompressFormat.PNG, 100, o); m.recycle(); a = o.toByteArray(); } byte[] b = a; main.post(() -> { shot = b; hand(); }); }).start();
  }
  /** the page may still be loading: it gets the picture as soon as it says that it is there */
  private void hand() { if (!ready || web == null) return; if (locked) { locked = false; web.evaluateJavascript("FLO.locked()", null); } else if (shot != null) { boolean f = full; full = false; web.evaluateJavascript(f ? "FLO.full()" : "FLO.shot()", null); } if (wantLive) { wantLive = false; web.evaluateJavascript("FLO.liveOn()", null); } if (wantMic) { wantMic = false; web.evaluateJavascript("FLO.mic&&FLO.mic()", null); } }

  /* ---------- Live: looks at the dots of the game again and again ---------- */
  /** from the app's own page: open the small window's page and let it start */
  void live() { if (live) return; if (panel == null) window(); wantLive = true; hand(); }
  private void stopLive() { live = false; full = false; if (eye != null) eye.quitSafely(); eye = null; eyes = null; lx = ly = null; dots = last = null; rest(); if (panel != null && !open) panel.setVisibility(View.GONE); }
  /** the page only keeps its pace while Android thinks that it can be seen: one dot of it stays */
  private void dot() { if (panel == null || open || !live) return; pp.x = pp.y = 0; pp.width = pp.height = 1; pp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; panel.setVisibility(View.VISIBLE); wm.updateViewLayout(panel, pp); }
  private final Runnable peek = new Runnable() { @Override public void run() {
    Handler e = eyes; if (e == null) return; try { if (!busy && !told) once(); } catch (Exception x) { } e.postDelayed(this, gap);
  } };
  private void once() {
    int[] X = lx, Y = ly; if (X == null || Y == null) return; Point s = size(); if (s.x != lw || s.y != lh) { lx = ly = null; main.post(() -> { try { if (vd != null) connect(); } catch (Exception e) { } side(); if (bub != null) wm.updateViewLayout(bub, bp); if (web != null) web.evaluateJavascript("FLO.turned()", null); }); return; }
    byte[] o = new byte[X.length * Y.length * 3]; synchronized (this) {
      Image i = reader == null ? null : reader.acquireLatestImage(); if (i == null) return; /* nothing on the screen has changed */
      try { if (i.getWidth() != lw || i.getHeight() != lh) return; Image.Plane p = i.getPlanes()[0]; ByteBuffer b = p.getBuffer(); int rs = p.getRowStride(), ps = p.getPixelStride(), k = 0; for (int y : Y) for (int x : X) { int q = y * rs + x * ps; o[k++] = b.get(q); o[k++] = b.get(q + 1); o[k++] = b.get(q + 2); } } finally { i.close(); }
    }
    byte[] l = last; if (l != null && l.length == o.length) { int n = 0; for (int k = 0; k < o.length && n < 8; k++) if (Math.abs((o[k] & 255) - (l[k] & 255)) > 24) n++; if (n < 8) return; }
    last = o; dots = o; told = true; main.post(() -> { if (web != null && ready) web.evaluateJavascript("FLO.frame()", null); else told = false; });
  }
  /** what is said, as text over the game: can't be tapped, every touch goes through it */
  private final Runnable quiet = () -> { if (cap != null) cap.setVisibility(View.GONE); };
  private void caption(String x, int ms) {
    main.removeCallbacks(quiet); if (x.isEmpty()) { quiet.run(); return; }
    if (cap == null) { cap = new TextView(ctx); cap.setTextColor(Color.WHITE); cap.setTextSize(15); cap.setPadding(dp(14), dp(9), dp(14), dp(10)); GradientDrawable g = new GradientDrawable(); g.setColor(0xe6161a2e); g.setCornerRadius(dp(16)); g.setStroke(dp(1), 0x66ffffff); cap.setBackground(g); cp = lay(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL); cp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; /* anything less see-through than 80 % and Android keeps the touches from the game */ cp.alpha = .72f; wm.addView(cap, cp); }
    /* under the game, else (sideways) at the lower edge: never on the texts that are read */
    Point s = size(); int[] Y = ly; int low = Y == null ? 0 : Y[Y.length - 1]; cap.setMaxWidth(Math.min(s.x - dp(24), dp(520))); if (low > 0 && low < s.y - dp(150)) { cp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL; cp.y = low + dp(10); } else { cp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL; cp.y = dp(Y == null ? 90 : 14); }
    cap.setText(x); cap.setVisibility(View.VISIBLE); wm.updateViewLayout(cap, cp); main.postDelayed(quiet, Math.max(1500, Math.min(15000, ms)));
  }

  /* ---------- the button ---------- */
  private WindowManager.LayoutParams lay(int ww, int hh, int g) { WindowManager.LayoutParams p = new WindowManager.LayoutParams(ww, hh, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, PixelFormat.TRANSLUCENT); p.gravity = g; if (Build.VERSION.SDK_INT >= 30) { p.setFitInsetsTypes(0); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; } return p; }
  private TextView round(String s, int from, int to, int d) {
    TextView t = new TextView(ctx); t.setText(s); t.setGravity(Gravity.CENTER); t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, d * .42f); t.setTextColor(Color.WHITE); t.setIncludeFontPadding(false); GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[] {from, to}); g.setShape(GradientDrawable.OVAL); g.setStroke(dp(1.5f), 0xaaffffff); t.setBackground(g); return t;
  }
  private final Runnable fade = () -> { if (bub != null && !open) bub.animate().alpha(.55f).setDuration(500); };
  private void awake() { main.removeCallbacks(fade); bub.animate().cancel(); bub.setAlpha(1); main.postDelayed(fade, 3500); }

  @SuppressLint("ClickableViewAccessibility")
  private void button() {
    int d = dp(52); bub = round("", 0xff5b6cf0, 0xff1d2a78, d); /* the logo of the app: its picture is made for a cut to two thirds */ android.graphics.drawable.LayerDrawable logo = new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[] {bub.getBackground(), getDrawable(R.drawable.icon_fg)}); int cut = -d * 17 / 100; logo.setLayerInset(1, cut, cut, cut, cut); bub.setBackground(logo); bub.setContentDescription(getString(R.string.app)); bub.setOnClickListener(v -> { boolean back = System.currentTimeMillis() - folded < 120000; folded = 0; /* folded up a moment ago: the same answer again */ if (back && !open && !live && web != null && ready) show(true); else if (live && web != null && ready) { show(!open); if (open) web.evaluateJavascript("FLO.live()", null); } else shoot(); });
    bp = lay(d, d, Gravity.TOP | Gravity.LEFT); side(); wm.addView(bub, bp); awake();
    bin = round("✕", 0xffd3352b, 0xff8d1a14, dp(64)); bin.setVisibility(View.GONE); WindowManager.LayoutParams q = lay(dp(64), dp(64), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL); q.y = dp(72); wm.addView(bin, q);
    int slop = ViewConfiguration.get(ctx).getScaledTouchSlop();
    bub.setOnTouchListener(new View.OnTouchListener() {
      float x0, y0; int px, py; boolean drag, held;
      final Runnable hold = () -> { held = true; bub.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS); mic(); };
      boolean over(MotionEvent e) { Point s = size(); float dx = e.getRawX() - s.x / 2f, dy = e.getRawY() - (s.y - dp(104)); return dx * dx + dy * dy < dp(84) * (float) dp(84); }
      @Override public boolean onTouch(View v, MotionEvent e) {
        switch (e.getActionMasked()) {
          case MotionEvent.ACTION_DOWN: x0 = e.getRawX(); y0 = e.getRawY(); px = bp.x; py = bp.y; drag = held = false; awake(); main.postDelayed(hold, 480); return true;
          case MotionEvent.ACTION_MOVE:
            if (held || !drag && Math.hypot(e.getRawX() - x0, e.getRawY() - y0) < slop * 1.5) return true;
            if (!drag) { drag = true; main.removeCallbacks(hold); bin.setVisibility(View.VISIBLE); } Point s = size(); bp.x = Math.max(0, Math.min(s.x - bp.width, px + Math.round(e.getRawX() - x0))); bp.y = Math.max(0, Math.min(s.y - bp.height, py + Math.round(e.getRawY() - y0))); wm.updateViewLayout(bub, bp);
            float z = over(e) ? 1.25f : 1f; bin.setAlpha(over(e) ? 1f : .8f); bub.setScaleX(2 - z); bub.setScaleY(2 - z); return true;
          case MotionEvent.ACTION_UP:
            main.removeCallbacks(hold); if (held) return true; if (!drag) { v.performClick(); return true; } bin.setVisibility(View.GONE); bub.setScaleX(1); bub.setScaleY(1); if (over(e)) { stopSelf(); return true; }
            Point t = size(); keep.edit().putBoolean("right", bp.x + bp.width / 2 > t.x / 2).putFloat("y", bp.y / (float) Math.max(1, t.y - bp.height)).apply(); side(); wm.updateViewLayout(bub, bp); return true;
          case MotionEvent.ACTION_CANCEL: main.removeCallbacks(hold); bin.setVisibility(View.GONE); return true;
        }
        return false;
      }
    });
  }
  /** at the edge it was dragged to, at the same height when the phone is turned */
  private void side() { Point s = size(); int m = dp(4); bp.x = keep.getBoolean("right", true) ? s.x - bp.width - m : m; bp.y = Math.round((s.y - bp.height) * keep.getFloat("y", .3f));
    /* in Live it would lie on what is read: below the game then, if there is room */
    int[] Y = ly; if (live && Y != null && bp.y + bp.height > Y[0] && bp.y < Y[Y.length - 1] && Y[Y.length - 1] + m + bp.height * 2 < s.y) bp.y = Y[Y.length - 1] + m + dp(56); }

  /* ---------- the window with the answer ---------- */
  @SuppressLint("SetJavaScriptEnabled")
  private void window() {
    ready = false; boolean n = (ctx.getResources().getConfiguration().uiMode & 48) == 32; panel = new FrameLayout(ctx); GradientDrawable g = new GradientDrawable(); g.setColor(n ? 0xff13131b : 0xffffffff); g.setCornerRadius(dp(20)); g.setStroke(dp(1), n ? 0xff3a3a4c : 0xffc9ccda); panel.setBackground(g); panel.setClipToOutline(true); panel.setPadding(dp(1), dp(1), dp(1), dp(1)); panel.setVisibility(View.GONE);
    web = new WebView(ctx); web.setBackgroundColor(Color.TRANSPARENT); hold(); WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setTextZoom(100); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setUserAgentString(s.getUserAgentString() + " ChallengeGuides/" + MainActivity.V);
    bridge = new Bridge(); web.addJavascriptInterface(bridge, "CGA");
    web.setWebViewClient(new WebViewClient() {
      /* only the guide itself is shown here; everything else opens in the app or the browser */
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (!r.isForMainFrame() || r.getUrl().toString().split("#")[0].equals(url.split("#")[0])) return false; toApp(r.getUrl().toString()); return true; }
      @Override public void onPageStarted(WebView v, String u, Bitmap f) { ready = false; wheel.setVisibility(View.VISIBLE); }
      /* a quick page may have said that it is there before Android reported its start */
      @Override public void onPageFinished(WebView v, String u) { v.evaluateJavascript("!!(window.FLO&&FLO.there)", r -> { if ("true".equals(r) && !ready && v == web) bridge.ready(); }); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { boolean o = open; drop(); if (o) main.post(() -> { if (bub != null && panel == null) window(); }); return true; }
    });
    /* questions of a page need an app behind them, there is none here */
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onJsAlert(WebView v, String u, String m, JsResult r) { r.cancel(); return true; }
      @Override public boolean onJsConfirm(WebView v, String u, String m, JsResult r) { r.cancel(); return true; }
      @Override public boolean onJsPrompt(WebView v, String u, String m, String d, JsPromptResult r) { r.cancel(); return true; }
      @Override public boolean onJsBeforeUnload(WebView v, String u, String m, JsResult r) { r.confirm(); return true; }
    });
    panel.addView(web, new FrameLayout.LayoutParams(-1, -1)); wheel = new ProgressBar(ctx); panel.addView(wheel, new FrameLayout.LayoutParams(dp(36), dp(36), Gravity.CENTER)); pp = lay(1, 1, Gravity.TOP | Gravity.LEFT); place(); wm.addView(panel, pp); front(); web.loadUrl(url);
  }
  /** On a DS emulator held upright both screens are as wide as the phone: the window lies on the lower one, so the upper one and the buttons stay free. Sideways: on the right.
      Anywhere else once it was dragged there (by its upper edge, see hold()). As high as what is in it, never more than that screen */
  @SuppressLint("NewApi")
  private void place() {
    if (pp == null) return; Point s = size(); int m = dp(8), T = dp(28), U = dp(28), L = 0, R = 0;
    /* never under the clock, the camera or the phone's own buttons */
    if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets i = wm.getMaximumWindowMetrics().getWindowInsets().getInsetsIgnoringVisibility(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout()); T = i.top; U = i.bottom; L = i.left; R = i.right; } boolean up = s.y >= s.x; int hh = tall > 0 ? tall : dp(180), ds = Math.round(s.x * .75f);
    pp.width = up ? Math.min(s.x - 2 * m, dp(480)) : Math.min(s.x / 2, dp(400)); pp.height = Math.max(dp(110), Math.min(hh, up ? Math.min(Math.max(dp(240), ds - m), s.y / 2) : s.y - T - U - 2 * m));
    float kx = keep.getFloat(up ? "ux" : "sx", -1), ky = keep.getFloat(up ? "uy" : "sy", -1);
    pp.x = kx >= 0 ? Math.round(kx * s.x) : up ? (s.x - pp.width) / 2 : s.x - pp.width - R - m; pp.y = ky >= 0 ? Math.round(ky * s.y) : up ? T + ds + m : (s.y - pp.height) / 2;
    /* Live reads the upper screen: on top of it the window would make it blind, so it goes under the game (its content can be scrolled there). Nobody moved it yet: also there, the lower screen is needed for tapping */
    int[] Y = ly; if (live && up && Y != null && Y.length > 191 && (ky < 0 ? pp.y < Y[Y.length - 1] : pp.y < Y[191] && pp.y + pp.height > Y[0])) { int low = Y[Y.length - 1] + dp(4), free = s.y - U - low; if (free >= dp(150)) { pp.height = Math.min(pp.height, free); pp.y = low; } else if (Y.length > 192) { pp.height = Math.min(pp.height, s.y - U - Y[191] - dp(4)); pp.y = Y[191] + dp(4); } }
    pp.x = Math.max(L, Math.min(s.x - pp.width - R, pp.x)); pp.y = Math.max(T, Math.min(s.y - pp.height - U, pp.y));
  }
  /** its upper edge can be dragged; the buttons there still work */
  @SuppressLint("ClickableViewAccessibility")
  private void hold() {
    int slop = ViewConfiguration.get(ctx).getScaledTouchSlop();
    web.setOnTouchListener(new View.OnTouchListener() {
      float x0, y0; int px, py; boolean edge, drag;
      @Override public boolean onTouch(View v, MotionEvent e) {
        switch (e.getActionMasked()) {
          case MotionEvent.ACTION_DOWN: x0 = e.getRawX(); y0 = e.getRawY(); px = pp.x; py = pp.y; edge = e.getY() < dp(50); drag = false; return false;
          case MotionEvent.ACTION_MOVE:
            if (!edge || !drag && Math.hypot(e.getRawX() - x0, e.getRawY() - y0) < slop * 1.5) return false;
            if (!drag) { drag = true; MotionEvent c = MotionEvent.obtain(e); c.setAction(MotionEvent.ACTION_CANCEL); v.onTouchEvent(c); c.recycle(); }
            Point s = size(); pp.x = Math.max(0, Math.min(s.x - pp.width, px + Math.round(e.getRawX() - x0))); pp.y = Math.max(0, Math.min(s.y - pp.height, py + Math.round(e.getRawY() - y0))); wm.updateViewLayout(panel, pp); return true;
          case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
            if (!drag) return false; drag = false; Point t = size(); boolean up = t.y >= t.x; keep.edit().putFloat(up ? "ux" : "sx", pp.x / (float) t.x).putFloat(up ? "uy" : "sy", pp.y / (float) t.y).apply(); place(); wm.updateViewLayout(panel, pp); veil(); return true;
        }
        return drag;
      }
    });
  }
  /** under the game there is only room for one of them: the button goes away while the window is there (— and ✕ close it, 🎤 is in it) */
  private void veil() { if (bub == null) return; int[] Y = ly; bub.setVisibility(open && live && Y != null && pp != null && pp.y >= Y[Y.length - 1] && bp.y < pp.y + pp.height && bp.y + bp.height > pp.y ? View.INVISIBLE : View.VISIBLE); }
  private void show(boolean on) { show(on, false); }
  /** talk = it may go on talking while the window is gone */
  private void show(boolean on, boolean talk) { open = on; if (panel == null) return; if (on) { pp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; place(); quiet.run(); wm.updateViewLayout(panel, pp); } panel.setVisibility(on ? View.VISIBLE : View.GONE); if (on) { bub.animate().cancel(); bub.setAlpha(1); } else { awake(); if (web != null && !talk) web.evaluateJavascript("window.FLO&&FLO.hush()", null); if (live) dot(); } veil(); }
  /** the button stays above the window */
  private void front() { if (bub == null) return; try { wm.removeView(bub); wm.addView(bub, bp); } catch (Exception e) { } }
  private void drop() { open = ready = false; stopLive(); told = false; if (bridge != null) bridge.speech.end(); bridge = null; if (panel != null) { try { wm.removeView(panel); } catch (Exception e) { } panel.removeAllViews(); } if (web != null) web.destroy(); panel = null; web = null; }

  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); main.postDelayed(this::fit, 250); main.postDelayed(this::fit, 1200); }
  /** Android sometimes knows the new size of the screen only a moment after it was turned */
  private void fit() { if (bub == null) return; side(); wm.updateViewLayout(bub, bp); if (panel != null) { if (live && !open) dot(); else { place(); wm.updateViewLayout(panel, pp); } } }

  private void toApp(String u) {
    show(false); boolean o = MainActivity.ours(u); if (!o && !u.startsWith("https://")) return;
    try { startActivity((o ? new Intent(this, MainActivity.class).putExtra("open", u) : new Intent(Intent.ACTION_VIEW, Uri.parse(u)).addCategory(Intent.CATEGORY_BROWSABLE)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { }
  }

  /** window.CGA of the page in the small window */
  class Bridge extends Base {
    Bridge() { super(FloatButton.this, x -> main.post(() -> { if (web != null) web.evaluateJavascript(x, null); })); }
    /** tells the website that this is the small window over the game */
    @JavascriptInterface public boolean small() { return true; }
    @JavascriptInterface public void ready() { main.post(() -> { ready = true; if (wheel != null) wheel.setVisibility(View.GONE); hand(); }); }
    /** the picture of the screen as PNG, in pieces; "" = there is none or it is over */
    @JavascriptInterface public String shot(int off, int len) { byte[] b = shot; if (b == null || off < 0 || off >= b.length) return ""; return Base64.encodeToString(b, off, Math.min(Math.min(len, 1 << 21), b.length - off), Base64.NO_WRAP); }
    @JavascriptInterface public void shotDone() { main.post(() -> shot = null); }
    /** how often it looks: every so many ms */
    @JavascriptInterface public void pace(int ms) { gap = Math.max(120, Math.min(2000, ms)); }
    /** the open window's upper and lower edge on the screen ("top,bottom", "" = closed): in Live it goes on looking, the page leaves out what the window covers */
    @JavascriptInterface public String over() { WindowManager.LayoutParams p = pp; return open && p != null ? p.y + "," + (p.y + p.height) : ""; }
    /** how high the content is, in CSS pixels */
    @JavascriptInterface public void tall(int px) { main.post(() -> { int t = dp(px + 4); if (t == tall || panel == null) return; tall = t; if (live && !open) return; place(); wm.updateViewLayout(panel, pp); veil(); }); }
    /* Live, see live(): on, off, one whole picture (to find the game), the dots to look at from now on, the dots themselves (3 bytes each, "" = none), the caption */
    @JavascriptInterface public String size() { Point s = FloatButton.this.size(); return s.x + "x" + s.y; }
    @JavascriptInterface public void liveOn() { main.post(() -> { live = true; if (panel != null && !open) dot(); if (vd == null) anew(); }); }
    @JavascriptInterface public void liveOff() { main.post(() -> { stopLive(); if (bub != null) { side(); wm.updateViewLayout(bub, bp); } }); }
    @JavascriptInterface public void liveFull() { main.post(() -> { if (!live || busy) return; if (vd == null) return; lx = ly = null; full = true; busy = true; try { connect(); main.postDelayed(() -> grab(0), 200); } catch (Exception e) { got(null); } }); }
    @JavascriptInterface public void live(String xs, String ys) {
      int[] X = nums(xs), Y = nums(ys); main.post(() -> { Point s = FloatButton.this.size(); if (!live || vd == null || X.length == 0 || Y.length == 0 || X[X.length - 1] >= s.x || Y[Y.length - 1] >= s.y) return; try { connect(); } catch (Exception e) { return; } lw = s.x; lh = s.y; last = null; told = false; lx = X; ly = Y; if (eye == null) { eye = new android.os.HandlerThread("eye", android.os.Process.THREAD_PRIORITY_DEFAULT); eye.start(); eyes = new Handler(eye.getLooper()); eyes.post(peek); } if (bub != null) { side(); wm.updateViewLayout(bub, bp); } if (open && panel != null) { place(); wm.updateViewLayout(panel, pp); veil(); } });
    }
    private int[] nums(String s) { String[] p = s.split(","); if (p.length > 1024) return new int[0]; int[] o = new int[p.length]; int l = -1; for (int i = 0; i < o.length; i++) { o[i] = Integer.parseInt(p[i]); if (o[i] <= l) return new int[0]; l = o[i]; } return o; }
    @JavascriptInterface public String frame() { byte[] b = dots; dots = null; told = false; return b == null ? "" : Base64.encodeToString(b, Base64.NO_WRAP); }
    @JavascriptInterface public void cap(String x, int ms) { main.post(() -> { if (bub != null && !(open && !x.isEmpty())) caption(x, ms); }); }
    /** the phone's speech recognition, in this language ("en-US"); "" = stop. The answer comes to FLO.heard */
    @JavascriptInterface public void listen(String l) { main.post(() -> FloatButton.this.listen(l)); }
    /** a picture (PNG, base64) goes to Android's share list, the reader picks where to */
    @JavascriptInterface public boolean report(String b64) {
      try { File[] O = Files.dir(FloatButton.this).listFiles(); if (O != null) for (File f : O) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete(); File f = new File(Files.dir(FloatButton.this), "challenge-guides-report-" + System.currentTimeMillis() / 1000 + ".png"); try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
        main.post(() -> { long t = System.currentTimeMillis(); try { Ask.share(FloatButton.this, f); } catch (Exception e) { } main.postDelayed(() -> { if (Ask.at >= t) show(false); else page("FLO.norep()"); }, 1200); }); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void again() { main.post(FloatButton.this::shoot); }
    /** the window goes away, the voice goes on; the button brings the same answer back */
    @JavascriptInterface public void fold() { main.post(() -> { show(false, true); folded = System.currentTimeMillis(); }); }
    @JavascriptInterface public void flip() { }
    @JavascriptInterface public void close() { main.post(() -> show(false)); }
    @JavascriptInterface public void open(String u) { main.post(() -> toApp(u)); }
  }
}
