package com.suryasujit.nexora;

import android.view.View;
import android.widget.ScrollView;
import androidx.test.espresso.ViewInteraction;
import androidx.test.ext.junit.rules.ActivityScenarioRule;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.hamcrest.Matcher;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import static androidx.test.espresso.Espresso.onView;
import static androidx.test.espresso.Espresso.closeSoftKeyboard;
import static androidx.test.espresso.assertion.ViewAssertions.matches;
import static androidx.test.espresso.matcher.ViewMatchers.*;
import static androidx.test.espresso.action.ViewActions.*;

@RunWith(AndroidJUnit4.class)
public class ShoppingPlanTest {
    @Rule public ActivityScenarioRule<MainActivity> rule = new ActivityScenarioRule<>(MainActivity.class);

    // Exercise actual touch scrolling, not the framework's requestRectangleOnScreen helper.
    private ViewInteraction reveal(Matcher<View> matcher) {
        ViewInteraction target = onView(matcher);
        for (int i = 0; i < 6; i++) {
            try {
                target.check(matches(isDisplayingAtLeast(85)));
                return target;
            } catch (AssertionError notVisibleYet) {
                onView(isAssignableFrom(ScrollView.class)).perform(swipeUp());
            }
        }
        target.check(matches(isDisplayingAtLeast(85)));
        return target;
    }

    @Test public void nativePlanPersistsAcrossRecreation() {
        closeSoftKeyboard();
        reveal(withHint("e.g. Compare watch styles")).perform(click(), typeText("Compare designs"));
        closeSoftKeyboard();
        reveal(withText("Add to shopping plan")).perform(click());
        reveal(withText("Compare designs")).check(matches(isDisplayed()));
        rule.getScenario().recreate();
        closeSoftKeyboard();
        reveal(withText("Compare designs")).check(matches(isDisplayed()));
        reveal(withContentDescription("Remove Compare designs")).perform(click());
        reveal(withText("Nothing planned yet.")).check(matches(isDisplayed()));
    }
}
