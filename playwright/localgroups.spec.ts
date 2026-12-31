import { test, expect } from "@playwright/test";
import { createNewGroup, createNewUser, expectVisible, loginUser, publishPostFromPostEditPage, setPostContent, postActionsButtonSelector } from "./playwrightUtils";

test("can create and edit events in group", async ({page, context}) => {
  // const nonOrganizerUser = await createNewUser();
  const [organizerUserA, organizerUserB] = await Promise.all([ createNewUser(), createNewUser() ]);

  const group = await createNewGroup({
    organizerIds: [organizerUserA._id, organizerUserB._id],
  });

  // Go to the group - ordinary users can't create events
  // TODO: it sure looks like LW lets people who aren't group organizers
  // create events for a given group on purpose.  But... why?
  // await loginUser(context, nonOrganizerUser);
  await page.goto(`/groups/${group._id}`);
  // await expect(page.getByText("New event")).not.toBeVisible();

  // Login as first group organizer and create event
  await loginUser(context, organizerUserA);
  await page.reload();
  await page.getByText("New event").click();
  await page.waitForURL("/newPost**");
  const title = "Test event title";
  await setPostContent(page, {
    title,
    body: "Test event body",
    titlePlaceholder: "Event name",
  });
  await publishPostFromPostEditPage({page, context});

  // Submitting the new event navigates to the event page
  await page.waitForURL("/events/**/test-event-title**");
  await expect(page.getByText(title).first()).toBeVisible();

  // Login as the second organizer, who should also be able to edit the event
  await loginUser(context, organizerUserB);
  await page.reload();
  await page.locator(postActionsButtonSelector).first().click();
  await page.getByText("Edit", {exact: true}).click();
  await page.waitForURL("/editPost**");
  const newBody = "Edited event body";
  await setPostContent(page, {body: newBody});
  await publishPostFromPostEditPage({page, context});

  // Submitting the new event navigates to the event page
  await page.waitForURL("/events/**/test-event-title**");
  await expectVisible(page.getByText(newBody));
});
