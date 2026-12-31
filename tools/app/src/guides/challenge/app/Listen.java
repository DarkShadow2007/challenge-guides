package guides.challenge.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import org.json.JSONObject;

/**
 * A question asked out loud over the game: the phone's own speech recognition writes down what is said, only after the reader has held the button or tapped the microphone, and only until the sentence is over.
 * The one that works on the phone itself comes first (Android 12 and newer); if it doesn't know the language, the phone's usual one, which may need the internet. The page gets FLO.heard({p: so far} | {t: all of it} | {e: why not}).
 */
class Listen implements RecognitionListener {
  interface Js { void run(String s); }
  private final Context c;
  private final Js js;
  private SpeechRecognizer rec;
  private String lang = "";
  private boolean own, done;
  Listen(Context c, Js js) { this.c = c; this.js = js; }

  static boolean may(Context c) { return c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }
  static boolean can(Context c) { return SpeechRecognizer.isRecognitionAvailable(c) || Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(c); }

  /* all of this on the main thread */
  void start(String l) { stop(); lang = l; done = false; own = Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(c); go(); }
  void stop() { done = true; SpeechRecognizer r = rec; rec = null; if (r != null) try { r.cancel(); r.destroy(); } catch (Exception e) { } }
  private void go() {
    try {
      if (!own && !SpeechRecognizer.isRecognitionAvailable(c)) { fail("off"); return; }
      rec = own && Build.VERSION.SDK_INT >= 31 ? SpeechRecognizer.createOnDeviceSpeechRecognizer(c) : SpeechRecognizer.createSpeechRecognizer(c); rec.setRecognitionListener(this);
      rec.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang).putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1));
    } catch (Exception e) { fail("off"); }
  }
  private void tell(String k, String v) { try { js.run("window.FLO&&FLO.heard&&FLO.heard(" + new JSONObject().put(k, v) + ")"); } catch (Exception e) { } }
  private void fail(String w) { if (done) return; stop(); tell("e", w); }
  private static String text(Bundle b) { ArrayList<String> L = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); return L == null || L.isEmpty() || L.get(0) == null ? "" : L.get(0).trim(); }

  @Override public void onPartialResults(Bundle b) { String t = text(b); if (!done && !t.isEmpty()) tell("p", t); }
  @Override public void onResults(Bundle b) { if (done) return; String t = text(b); if (t.isEmpty()) fail("none"); else { stop(); tell("t", t); } }
  @Override public void onError(int e) {
    if (done) return; boolean quiet = e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
    /* the one on the phone doesn't know this language or isn't set up: the usual one */
    if (own && !quiet && e != SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { own = false; SpeechRecognizer r = rec; rec = null; try { if (r != null) r.destroy(); } catch (Exception x) { } if (SpeechRecognizer.isRecognitionAvailable(c)) { go(); return; } }
    fail(quiet ? "none" : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "perm" : e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER ? "net" : e == 12 || e == 13 ? "off" : "none");
  }
  @Override public void onReadyForSpeech(Bundle b) { }
  @Override public void onBeginningOfSpeech() { }
  @Override public void onRmsChanged(float f) { }
  @Override public void onBufferReceived(byte[] b) { }
  @Override public void onEndOfSpeech() { }
  @Override public void onEvent(int t, Bundle b) { }
}
