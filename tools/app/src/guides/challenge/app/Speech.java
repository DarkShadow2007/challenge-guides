package guides.challenge.app;

import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** The phone's own voices: pages shown inside an app don't get them from the browser. public/ask.js uses it like a browser's speechSynthesis. */
class Speech {
  interface Js { void run(String s); }
  private final Context c;
  private final Js js;
  private TextToSpeech tts;
  private boolean ok;
  Speech(Context c, Js js) { this.c = c.getApplicationContext(); this.js = js; }

  private synchronized void up() {
    if (tts != null) return;
    tts = new TextToSpeech(c, r -> { ok = r == TextToSpeech.SUCCESS; js.run("window.CGTTS&&CGTTS('',1)"); });
    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
      @Override public void onStart(String id) { }
      @Override public void onDone(String id) { js.run("window.CGTTS&&CGTTS('" + id + "',1)"); }
      @Override public void onError(String id) { js.run("window.CGTTS&&CGTTS('" + id + "',0)"); }
    });
  }
  /** [{name, lang, localService}]; empty until the phone's voices are there (then CGTTS('') is called) */
  synchronized String list() {
    up(); JSONArray a = new JSONArray(); if (!ok) return "[]";
    try { Set<Voice> v = tts.getVoices(); Voice d = tts.getDefaultVoice(); if (v != null) for (Voice x : v) { if (x.getFeatures() != null && x.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue; /* those would send the text away */ if (x.isNetworkConnectionRequired()) continue; a.put(new JSONObject().put("name", x.getName()).put("voiceURI", x.getName()).put("lang", x.getLocale().toLanguageTag()).put("localService", !x.isNetworkConnectionRequired()).put("default", d != null && d.getName().equals(x.getName()))); } } catch (Exception e) { }
    return a.toString();
  }
  synchronized void say(String id, String x, String lang, String name, float rate) {
    if (!id.matches("\\d{1,9}")) return; up(); if (!ok) { js.run("window.CGTTS&&CGTTS('" + id + "',0)"); return; }
    try { Voice w = null; Set<Voice> v = name.isEmpty() ? null : tts.getVoices(); if (v != null) for (Voice y : v) if (y.getName().equals(name)) w = y; if (w != null) tts.setVoice(w); else plain(Locale.forLanguageTag(lang)); tts.setSpeechRate(rate); tts.speak(x, TextToSpeech.QUEUE_ADD, new Bundle(), id); } catch (Exception e) { js.run("window.CGTTS&&CGTTS('" + id + "',0)"); }
  }
  /** the voice the phone itself uses for this language, as long as it speaks on the phone; else the best one that does */
  private void plain(Locale l) {
    tts.setLanguage(l); Voice d = tts.getVoice(), b = null; if (d != null && !d.isNetworkConnectionRequired()) return; Set<Voice> v = tts.getVoices(); if (v == null) return;
    for (Voice x : v) if (x.getLocale().getLanguage().equals(l.getLanguage()) && !x.isNetworkConnectionRequired() && (x.getFeatures() == null || !x.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) { boolean c = x.getLocale().getCountry().equals(l.getCountry()), k = b != null && b.getLocale().getCountry().equals(l.getCountry()); if (b == null || c && !k || c == k && x.getQuality() > b.getQuality()) b = x; }
    if (b != null) tts.setVoice(b);
  }
  synchronized void hush() { if (tts != null) try { tts.stop(); } catch (Exception e) { } }
  synchronized void end() { if (tts != null) try { tts.shutdown(); } catch (Exception e) { } tts = null; ok = false; }
}
