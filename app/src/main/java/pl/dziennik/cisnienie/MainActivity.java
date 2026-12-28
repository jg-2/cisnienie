package pl.dziennik.cisnienie;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int PHOTO = 1, CSV = 2, PICK = 3;
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private Uri photoUri;
    private String csvData;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (getActionBar() != null) getActionBar().hide();
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.addJavascriptInterface(this, "Android");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                if (!p.isCaptureEnabled()) {
                    String[] types = p.getAcceptTypes();
                    boolean image = types.length > 0 && types[0].startsWith("image");
                    Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                    pick.addCategory(Intent.CATEGORY_OPENABLE);
                    pick.setType(image ? "image/*" : "*/*");
                    startActivityForResult(pick, PICK);
                    return true;
                }
                try {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Images.Media.DISPLAY_NAME, "cisnienie_" + System.currentTimeMillis() + ".jpg");
                    cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    photoUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                    Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    i.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
                    i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    startActivityForResult(i, PHOTO);
                } catch (Exception e) {
                    fileCallback = null;
                    Toast.makeText(MainActivity.this, "Nie można otworzyć aparatu", Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @JavascriptInterface
    public void saveCsv(String name, String data) {
        runOnUiThread(() -> {
            csvData = data;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("text/csv");
            i.putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(i, CSV);
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent result) {
        if (req == PICK && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, result));
            fileCallback = null;
        } else if (req == PHOTO && fileCallback != null) {
            if (res == RESULT_OK) {
                fileCallback.onReceiveValue(new Uri[]{photoUri});
            } else {
                getContentResolver().delete(photoUri, null, null);
                fileCallback.onReceiveValue(null);
            }
            fileCallback = null;
        } else if (req == CSV && res == RESULT_OK && result != null) {
            try (OutputStream out = getContentResolver().openOutputStream(result.getData())) {
                out.write(csvData.getBytes(StandardCharsets.UTF_8));
                Toast.makeText(this, "Zapisano plik", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Nie udało się zapisać pliku", Toast.LENGTH_LONG).show();
            }
        }
    }
}
