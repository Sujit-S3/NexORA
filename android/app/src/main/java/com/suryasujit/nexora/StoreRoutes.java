package com.suryasujit.nexora;
import java.util.List;
import java.util.Arrays;
public final class StoreRoutes {
 private static final String ORIGIN="https://nex-ora-jade.vercel.app";
 private static final List<String> ROUTES=Arrays.asList("/products","/wishlist","/cart","/checkout","/orders","/profile","/login","/register","/concierge","/privacy-policy","/terms-of-service");
 public static String url(String route) {
  if(!ROUTES.contains(route)) throw new IllegalArgumentException("Unknown store route");
  return ORIGIN+route;
 }
 private StoreRoutes(){}
}