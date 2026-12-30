package guides.challenge.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands single files of the app's own "out" folder to the camera and to apps you share with. Nothing else can be read through it. */
public class Files extends ContentProvider {
  static File dir(Context c) { File d = new File(c.getCacheDir(), "out"); d.mkdirs(); return d; }
  static Uri uri(File f) { return new Uri.Builder().scheme("content").authority("guides.challenge.app.files").appendPath(f.getName()).build(); }
  /** a plain file name, whatever came in */
  static String clean(String n) { n = n == null ? "" : n.replaceAll("[^\\p{L}\\p{N}._ -]", "_").trim(); while (n.startsWith(".")) n = n.substring(1); return n.isEmpty() ? "file" : n.length() > 90 ? n.substring(n.length() - 90) : n; }
  static String type(String n) {
    n = n.toLowerCase(); int i = n.lastIndexOf('.'); String m = i < 0 ? null : android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(n.substring(i + 1)); return m == null ? "application/octet-stream" : m;
  }
  private File file(Uri u) throws FileNotFoundException {
    if (u.getPathSegments().size() != 1) throw new FileNotFoundException(); String n = u.getLastPathSegment(); if (!clean(n).equals(n)) throw new FileNotFoundException(); return new File(dir(getContext()), n);
  }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.parseMode(mode)); }
  @Override public String getType(Uri u) { return type(String.valueOf(u.getLastPathSegment())); }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    if (p == null) p = new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}; MatrixCursor c = new MatrixCursor(p, 1); Object[] r = new Object[p.length];
    try { File f = file(u); for (int i = 0; i < p.length; i++) r[i] = OpenableColumns.DISPLAY_NAME.equals(p[i]) ? f.getName() : OpenableColumns.SIZE.equals(p[i]) ? (Object) f.length() : null; c.addRow(r); } catch (FileNotFoundException e) { }
    return c;
  }
  @Override public boolean onCreate() { return true; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
