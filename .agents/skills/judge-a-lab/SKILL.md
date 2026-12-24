---
name: judge-a-lab
description: How a lab on luisblanco.dev is judged. Twelve lines that a finished lab meets, how to test each one, and who may give the verdict. Use before planning a change to a lab, and again before opening its pull request.
---

# How a lab is judged

The measure is Exomania, the lab of planets around other stars. The first ten lines are what makes it work. The last two
are what its next step adds. A platform is finished when all twelve are fully there.

Read each line as a question about the page a visitor opens, never about the code behind it.

| | The line | How to test it |
|---|---|---|
| 1 | A living world fills the window, and the first picture comes within a second. | Open the page in a fresh browser. Look at one second. Is there a picture, edge to edge, and does it move? |
| 2 | Your first touch moves the thing itself. | Drag, press or type without reading anything. Does the subject answer, or only a control? |
| 3 | It holds real, named things from a sourced record. | Pick one. Follow its source. Does the source say what the page says? |
| 4 | The first screen says what is invented. | Cover the rest of the page. Can a visitor tell the measured from the imagined? |
| 5 | There is always another one, different for a reason. | Ask for another ten times. Say why the third differs from the second. |
| 6 | You can go closer, through several scales. | Go in. Is there something new at each distance, or the same picture larger? |
| 7 | One law computes everything you see. | Change one input. Does every part of the picture that depends on it follow? |
| 8 | Any still could stand alone as a photograph. | Stop it at ten random moments. How many would you put on a wall? |
| 9 | The controls are made of the subject. | Look for a panel of sliders. There should be none. |
| 10 | There is a reason to come back tomorrow. | What will be different tomorrow, and does the visitor know it? |
| 11 | You can go inside it, and it has its own sound. | Go in. Close your eyes. Does it still say where you are? |
| 12 | What you found can be kept and sent. | Send the link to a clean browser. Does the same thing open, from the same angle? |

## Reading a line

- **0, missing.** A visitor cannot find it.
- **1, begun.** It is there for some of the subject, or only for a visitor who knows where to look.
- **2, there.** A stranger meets it without help, on a phone and on a wide window.

When you are between two readings, give the lower one. A feature nobody finds is missing.

## Before you build

1. Open the lab and use it for five minutes as a visitor would. Write down where you stopped, waited or did not know what
   to do. That list outranks your ideas.
2. Say which of the twelve lines the job raises, from what to what, and what a visitor will notice. A job that raises no
   line needs another reason, such as a repair.
3. Look for a published method before you invent one. Write down the source, what you took from it, and where it stops
   being valid.
4. A missing look is almost always a missing cause or a weak composition. Find that before adding an effect.

## Before you open the pull request

- Go through the twelve lines again on the page as it is now. Say in the pull request which one moved, and what you saw
  that makes you say so.
- Say what got worse. A change to the picture that costs speed on a phone is a trade, and the owner makes it.
- Take ten stills at moments you did not choose. Show the worst one beside the best.
- Check one number on the page against its source, by hand.

## Who gives the verdict

The builder describes and shows. The owner decides. The grades in `labs/levels/*.json`, on the scale in `LABS_LEVELS.md`,
come from an independent reader who did not build the lab. Builders here have rated their own work several levels too high,
so your own reading is evidence for the owner and never a grade.
