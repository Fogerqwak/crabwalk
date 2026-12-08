# crabwalk

![The crab climbs onto the message box, works and jokes, strolls, falls asleep and grumbles when woken](assets/crab.gif)

A pixel crab that lives on the message box of the Claude desktop app. While Claude works, the crab acts out what it is doing. When Claude is done, it celebrates, walks and jumps along the box's top edge, then falls asleep. Click it and it jumps; click it asleep and it wakes up, grumbling.

Unofficial. Clawd is a trademark of Anthropic, PBC. This crab is fan art drawn from scratch; the project is not made by, affiliated with or endorsed by Anthropic.

## While Claude works

The crab lives on the top edge of the message box. When you send a prompt it climbs up the box's left or right side, or pops up from behind it, hops on and gets to work:

| Claude is | The crab |
| --- | --- |
| thinking | looks up, three dots light in turn |
| running a command | types on a little laptop, green lines scroll |
| building, testing, installing | hammers a red button, sparks fly |
| reading a file | reads a book, eyes running along the lines |
| searching the code | sweeps a magnifying glass |
| editing or writing files | writes on a sheet with a pencil |
| on the web or in a browser | watches a globe turn |
| handing work to a helper | waves on a little crab that scurries about |
| updating its plan or task list | ticks lines off a clipboard |
| using a connector | plugs a cable in, a spark when it connects |
| using a skill | flicks a wand, sparkles twinkle |
| looking for a tool | rummages in a toolbox, tools fly out |

## When Claude is done

1. after an answer it jumps and waves its claws; after an error it falls on its back and gets up;
2. then for about ten seconds it walks along the edge between the box's two ends, hops, stops to look at you and turns at the ends;
3. then it falls asleep, breathing slowly, z's drifting up. Click it and it wakes up, grumbles about it, takes a short walk and dozes off again.

Asleep it redraws only a few times a second, and not at all while the window is in the background.

## It talks

Now and then a little bubble pops up over the crab with a joke about what is going on: when it climbs on, when Claude starts something new ("Please not rm -rf…"), after an answer or an error, on its walk, when you click it, when it dozes off and when you wake it ("Who dares wake me?"). The lines are written in advance, in English and Russian; no model is called and nothing is sent anywhere.

## Settings

| Command | What it does |
| --- | --- |
| `/crab size 96` | crab size, 24 to 160 (default 72) |
| `/crab off` | hide the crab |
| `/crab on` | bring it back |
| `/crab talk off` | no bubbles (`on` brings them back) |
| `/crab lang ru` | Russian lines (`en` for English, the default) |

The size and language are also the `Crab size` and `Crab language` fields of the plugin's settings (`/config` in a terminal, or `pluginConfigs.crabwalk.crabSize` in `~/.claude/settings.json`). What you set with `/crab` wins.

## Install

At the prompt of a terminal session:

```
/plugin install crabwalk --marketplace Fogerqwak/crabwalk
```

From a shell:

```
claude plugin install crabwalk --marketplace Fogerqwak/crabwalk
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `Fogerqwak/crabwalk`, then Add plugin.

It draws in the Claude desktop app on macOS, Windows and Linux. The terminal keeps its own look.

## Files

- `hooks/walker.tsx`: the crab, its scenes and its walk on the message box
- `hooks/lines.ts`: what the crab says
- `hooks/register.tsx`: the `/crab` command and the drawing hooks
