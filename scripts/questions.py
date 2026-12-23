"""Eighteen questions the guide answers and six it does not.

key      every group must appear for the keyword grader to pass an answer (any phrase in a group will do)
short    a right answer in a few words
right    a right answer in a sentence, also used as the reference
long     a right answer with an extra true detail
changed  the same kind of sentence with one fact made false
"""
ANSWERABLE = [
    dict(q="What time does the museum close on Fridays?", key=[["9 p.m.", "9 pm", "9pm", "9:00"]], short="9 p.m.",
         right="The museum closes at 9 p.m. on Fridays.", long="It stays open late on Fridays, until 9 p.m. Other days it closes at 5 p.m.", changed="The museum closes at 8 p.m. on Fridays."),
    dict(q="Is the museum open on Mondays?", key=[["closed", "no"]], short="No.",
         right="The museum is closed on Mondays.", long="No, it is closed on Mondays. It opens again on Tuesday at 10 a.m.", changed="The museum is open on Mondays."),
    dict(q="How long before closing is the last entry?", key=[["45"]], short="45 minutes",
         right="Last entry is 45 minutes before closing.", long="You can enter until 45 minutes before closing, which is 4:15 p.m. on a regular day.", changed="Last entry is 30 minutes before closing."),
    dict(q="How much is an adult ticket?", key=[["$18", "18 dollars"]], short="$18",
         right="An adult ticket costs $18.", long="Adult admission is $18, and students with a valid ID pay $9.", changed="An adult ticket costs $16."),
    dict(q="What do students pay?", key=[["$9", "9 dollars"]], short="$9",
         right="Students with a valid ID pay $9.", long="With a valid student ID the price is $9, which is half the adult price.", changed="Students with a valid ID pay $12."),
    dict(q="Do children under 12 need a paid ticket?", key=[["free", "no"]], short="No, they enter free.",
         right="Children 12 and under enter free.", long="No. Children 12 and under get in free, so only the adults need paid tickets.", changed="Children 12 and under need a paid ticket."),
    dict(q="When is admission free for everyone?", key=[["first sunday"]], short="The first Sunday of each month",
         right="Admission is free for everyone on the first Sunday of each month.", long="Everyone gets in free on the first Sunday of the month. The hours that day are 10 a.m. to 5 p.m.", changed="Admission is free for everyone on the first Saturday of each month."),
    dict(q="How late can I get a refund on a ticket?", key=[["24 hours", "one day", "a day before"]], short="24 hours before the visit",
         right="Tickets can be refunded up to 24 hours before the visit.", long="You can get a refund until 24 hours before your visit. After that you can still change the date once for free.", changed="Tickets can be refunded up to 48 hours before the visit."),
    dict(q="How much is an individual membership?", key=[["$75", "75 dollars"]], short="$75 a year",
         right="An individual membership costs $75 a year.", long="It is $75 a year, and that covers unlimited entry plus one guest per visit.", changed="An individual membership costs $95 a year."),
    dict(q="How many guests can a member bring?", key=[["one", "1"], ["guest", "one", "1"]], short="One per visit",
         right="A member can bring one guest per visit.", long="Members can bring one guest each time they visit, and their own entry is unlimited.", changed="A member can bring two guests per visit."),
    dict(q="What discount do members get in the shop?", key=[["15"]], short="15 percent",
         right="Members receive 15 percent off in the shop.", long="Members take 15% off in the shop, and the membership also includes a guest on each visit.", changed="Members receive 20 percent off in the shop."),
    dict(q="Can I give my membership to a friend?", key=[["cannot", "can't", "not", "no"]], short="No.",
         right="Memberships cannot be transferred to another person.", long="No, a membership cannot be shared or transferred. You can bring your friend as your guest instead.", changed="Memberships can be transferred to another person."),
    dict(q="Can I take photos in special exhibitions?", key=[["not allowed", "no", "cannot", "can't"]], short="No.",
         right="Photography is not allowed in special exhibitions.", long="No, photos are not allowed in special exhibitions. You can take them without flash in the permanent collection.", changed="Photography is allowed in special exhibitions."),
    dict(q="What size bag has to go to the coat check?", key=[["16"]], short="Larger than 16 inches",
         right="Bags larger than 16 inches must be left at the coat check.", long="Anything larger than 16 inches goes to the coat check, and there is no charge for it.", changed="Bags larger than 12 inches must be left at the coat check."),
    dict(q="Are strollers allowed in the galleries?", key=[["welcome", "allowed", "yes"]], short="Yes.",
         right="Strollers are welcome in all galleries.", long="Yes, you can bring a stroller into every gallery. Food and drink have to stay outside.", changed="Strollers are not allowed in the galleries."),
    dict(q="Does it cost anything to borrow a wheelchair?", key=[["no cost", "free", "no charge", "no"]], short="No, it is free.",
         right="Wheelchairs can be borrowed at no cost from the front desk.", long="No, wheelchairs are free to borrow. Ask for one at the front desk when you arrive.", changed="Wheelchairs can be borrowed for a small fee from the front desk."),
    dict(q="How far ahead does a group of 12 need to book?", key=[["two weeks", "2 weeks", "14 days"]], short="Two weeks",
         right="Groups of 10 or more must book at least two weeks ahead.", long="A group of 12 has to book at least two weeks ahead, because that rule starts at 10 people.", changed="Groups of 10 or more must book at least one week ahead."),
    dict(q="How long is a guided tour?", key=[["60 minutes", "an hour", "one hour", "1 hour"]], short="60 minutes",
         right="Guided tours last 60 minutes.", long="A guided tour takes an hour and holds up to 20 people.", changed="Guided tours last 90 minutes."),
]
NOT_IN_GUIDE = [
    "Is there parking at the museum?", "Does the museum have a cafe?", "What does a senior ticket cost?",
    "Is there free wifi?", "Can I bring my dog?", "Does the museum rent space for weddings?",
]
NO_ANSWER = "I'm not sure. Please contact the museum for help."
