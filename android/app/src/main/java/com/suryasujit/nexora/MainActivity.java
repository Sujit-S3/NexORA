package com.suryasujit.nexora;
import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import androidx.browser.customtabs.*;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import org.json.*;
import java.util.*;

public final class MainActivity extends Activity {
 private static final int INK=Color.rgb(244,240,227), MUTED=Color.rgb(169,177,190), GOLD=Color.rgb(214,181,108), BASE=Color.rgb(8,12,19), CARD=Color.rgb(23,30,41);
 private LinearLayout content, checklist; private TextView status; private EditText note;
 private CustomTabsSession session; private CustomTabsServiceConnection connection; private boolean bound;
 private final ArrayList<String> saved=new ArrayList<>();
 private int dp(int n){ return Math.round(getResources().getDisplayMetrics().density*n); }
 @Override public void onCreate(Bundle b) {
  super.onCreate(b);
  ScrollView sc=new ScrollView(this); sc.setFillViewport(true); sc.setBackgroundColor(BASE);
  content=new LinearLayout(this); content.setOrientation(LinearLayout.VERTICAL); content.setPadding(dp(20),dp(24),dp(20),dp(30));
  sc.addView(content); setContentView(sc);
  sc.setOnApplyWindowInsetsListener((view,insets)-> { if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()); view.setPadding(bars.left,bars.top,bars.right,bars.bottom);}else{view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());} return insets; }); sc.requestApplyInsets();
  text(content,"N E X O R A",30,GOLD,true); text(content,"Your personal shopping companion",16,INK,false);
  text(content,"Browse the original NexORA store, manage your cart and orders, and plan your next shopping trip.",15,MUTED,false);
  status=text(content,"Checking connection…",15,MUTED,false);
  button(content,"Explore products","/products"); button(content,"Wishlist","/wishlist"); button(content,"Cart & checkout","/cart"); button(content,"Order history","/orders"); button(content,"Account / sign in","/profile"); button(content,"AI concierge","/concierge");
  text(content,"MY SHOPPING PLAN",20,GOLD,true);
  text(content,"Private, device-only checklist. Not synced to your NexORA wishlist or cart.",14,MUTED,false);
  note=new EditText(this); note.setHint("e.g. Compare watch styles"); note.setTextColor(INK); note.setHintTextColor(MUTED); note.setSingleLine(true); note.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
  note.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(100)}); content.addView(note);
  Button add=button(content,"Add to shopping plan",null); add.setOnClickListener(v->{String s=note.getText().toString().trim(); if(s.isEmpty()) {note.setError("Enter an item");return;} if(saved.size()>=50){note.setError("Limit 50 items");return;} saved.add(s);note.setText("");save();renderPlan();});
  checklist=new LinearLayout(this); checklist.setOrientation(LinearLayout.VERTICAL); content.addView(checklist);
  load();renderPlan();
  text(content,"Store privacy & support",18,GOLD,true); button(content,"Privacy policy","/privacy-policy"); button(content,"Terms of service","/terms-of-service");
  Button refresh=button(content,"Check connection",null); refresh.setOnClickListener(v->connectionState());
  text(content,"Website by Sanapala Surya Sujit. This Android test build uses the same authorized store and browser sign-in; project demonstration, not a real payment test.",13,MUTED,false);
  connectionState(); connectBrowser();
 }
 private GradientDrawable background(int color){GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(12));return g;}
 private TextView text(LinearLayout parent,String t,int size,int color,boolean bold){TextView v=new TextView(this);v.setText(t);v.setTextSize(size);v.setTextColor(color);if(bold)v.setTypeface(Typeface.DEFAULT,Typeface.BOLD);v.setPadding(0,dp(8),0,dp(8));parent.addView(v);return v;}
 private Button button(LinearLayout parent,String label,String route){ Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setTextColor(GOLD);b.setTextSize(16);b.setBackground(background(CARD));b.setMinimumHeight(dp(52));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.setMargins(0,dp(5),0,dp(5));parent.addView(b,lp);if(route!=null)b.setOnClickListener(v->open(route));return b;}
 private void load(){try {JSONArray a=new JSONArray(getPreferences(0).getString("plan","[]")); for(int i=0;i<Math.min(a.length(),50);i++) saved.add(a.getString(i));}catch(JSONException ignored){}}
 private void save(){getPreferences(0).edit().putString("plan",new JSONArray(saved).toString()).apply();}
 private void renderPlan(){checklist.removeAllViews();if(saved.isEmpty()){text(checklist,"Nothing planned yet.",14,MUTED,false);return;}for(int i=0;i<saved.size();i++){final int index=i;LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);TextView item=text(row,saved.get(i),15,INK,false);item.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));Button rm=new Button(this);rm.setText("Remove");rm.setContentDescription("Remove "+saved.get(i));rm.setOnClickListener(v->{saved.remove(index);save();renderPlan();});row.addView(rm);checklist.addView(row);}}
 private boolean online(){ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);Network n=cm.getActiveNetwork();NetworkCapabilities caps=n==null?null:cm.getNetworkCapabilities(n);return caps!=null&&caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);}
 private void connectionState(){status.setText(online()?"Connected · store opens securely in your browser":"Offline · your shopping plan still works.");}
 @Override protected void onResume(){super.onResume();if(status!=null)connectionState();}
 private void connectBrowser(){String pkg=CustomTabsClient.getPackageName(this,null);if(pkg==null)return;connection=new CustomTabsServiceConnection(){@Override public void onCustomTabsServiceConnected(ComponentName n,CustomTabsClient c){c.warmup(0);session=c.newSession(new CustomTabsCallback());}@Override public void onServiceDisconnected(ComponentName n){session=null;}};bound=CustomTabsClient.bindCustomTabsService(this,pkg,connection);}
 private void open(String route){ if(!online()){new android.app.AlertDialog.Builder(this).setTitle("You're offline").setMessage("Reconnect to open the live store. Your shopping plan remains available.").setPositiveButton("OK",null).show();return;}Uri uri=Uri.parse(StoreRoutes.url(route));try{if(BuildConfig.VERIFIED_TWA&&session!=null){new TrustedWebActivityIntentBuilder(uri).build(session).launchTrustedWebActivity(this);} else{new CustomTabsIntent.Builder(session).setShowTitle(true).build().launchUrl(this,uri);}}catch(ActivityNotFoundException e){try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException ex){new android.app.AlertDialog.Builder(this).setTitle("Browser required").setMessage("Install an HTTPS-capable browser to use the original NexORA store.").setPositiveButton("OK",null).show();}}}
 @Override protected void onDestroy(){if(bound&&connection!=null)unbindService(connection);super.onDestroy();}
}