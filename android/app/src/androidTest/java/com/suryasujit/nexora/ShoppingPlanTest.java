package com.suryasujit.nexora;
import androidx.test.ext.junit.rules.ActivityScenarioRule;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.espresso.action.ViewActions;
import androidx.test.espresso.matcher.ViewMatchers;
import org.junit.Rule;import org.junit.Test;import org.junit.runner.RunWith;
import static androidx.test.espresso.Espresso.onView;import static androidx.test.espresso.assertion.ViewAssertions.matches;import static androidx.test.espresso.matcher.ViewMatchers.*;import static androidx.test.espresso.action.ViewActions.*;
@RunWith(AndroidJUnit4.class) public class ShoppingPlanTest{
 @Rule public ActivityScenarioRule<MainActivity> rule=new ActivityScenarioRule<>(MainActivity.class);
 @Test public void nativePlanPersistsAcrossRecreation(){
  onView(withHint("e.g. Compare watch styles")).perform(scrollTo(),typeText("Compare designs"),closeSoftKeyboard());
  onView(withText("Add to shopping plan")).perform(scrollTo(),click());
  onView(withText("Compare designs")).perform(scrollTo()).check(matches(isDisplayed()));
  rule.getScenario().recreate();
  onView(withText("Compare designs")).perform(scrollTo()).check(matches(isDisplayed()));
  onView(withContentDescription("Remove Compare designs")).perform(scrollTo(),click());
  onView(withText("Nothing planned yet.")).perform(scrollTo()).check(matches(isDisplayed()));
 }
}