import { useEffect, useState } from "react";
import {
  MeshNameInput,
  useNamedPeer,
  type MeshConfig,
  type YRoom,
} from "@baditaflorin/mesh-common";
export type Listing = {
  id: string;
  kind: "lost" | "found";
  title: string;
  details: string;
  resolved: boolean;
  author: string;
};
export const validListing = (t: string, d: string) =>
  t.trim().length >= 3 && t.length <= 80 && d.trim().length >= 3 && d.length <= 300;
type Props = { room: YRoom | null; config: MeshConfig };
export function Feature({ room, config }: Props) {
  const named = useNamedPeer(config, room),
    [kind, setKind] = useState<"lost" | "found">("lost"),
    [title, setTitle] = useState(""),
    [details, setDetails] = useState(""),
    [rev, setRev] = useState(0);
  useEffect(() => {
    if (!room) return;
    const a = room.doc.getArray<Listing>("listings"),
      f = () => setRev((x) => x + 1);
    a.observe(f);
    return () => a.unobserve(f);
  }, [room]);
  void rev;
  const list = room?.doc.getArray<Listing>("listings").toArray() ?? [],
    add = () => {
      if (room && validListing(title, details)) {
        room.doc.getArray<Listing>("listings").push([
          {
            id: crypto.randomUUID(),
            kind,
            title: title.trim(),
            details: details.trim(),
            resolved: false,
            author: named.name || "Room member",
          },
        ]);
        setTitle("");
        setDetails("");
      }
    },
    resolve = (id: string) => {
      if (!room) return;
      const a = room.doc.getArray<Listing>("listings"),
        i = a.toArray().findIndex((x) => x.id === id);
      if (i >= 0) {
        const x = a.get(i);
        if (x) {
          a.delete(i, 1);
          a.insert(i, [{ ...x, resolved: true }]);
        }
      }
    };
  return (
    <main className="sheet">
      <header>
        <h1>Lost something? Ask the room.</h1>
        <p className="note">
          Everyone in this room sees the list. Please leave out phone numbers and addresses.
        </p>
      </header>
      <section>
        <label>
          I have
          <select
            aria-label="Listing kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as "lost" | "found")}
          >
            <option value="lost">Lost</option>
            <option value="found">Found</option>
          </select>
        </label>
        <label>
          What is it?
          <input
            aria-label="Item title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Blue umbrella"
            maxLength={80}
          />
        </label>
        <label>
          Where and when?
          <textarea
            aria-label="Item details"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="By the east door, before lunch"
            maxLength={300}
          />
        </label>
        <MeshNameInput
          label="Display name"
          value={named.name}
          onChange={named.setName}
          placeholder="Name in this room"
          maxLength={32}
          showCounter
        />
        <div className="row">
          <button className="main" onClick={add} disabled={!room || !validListing(title, details)}>
            Post to this room
          </button>
        </div>
      </section>
      <section aria-live="polite">
        <h2>In this room</h2>
        {list.length ? (
          <ol className="things">
            {list.map((x) => (
              <li key={x.id} className={x.resolved ? "solved" : undefined}>
                <span className="kind">
                  {x.resolved ? "Back home" : x.kind === "lost" ? "Lost" : "Found"}
                </span>
                <b>{x.title}</b>
                <p>{x.details}</p>
                <small className="note">Posted by {x.author}</small>
                {!x.resolved && (
                  <button onClick={() => resolve(x.id)}>
                    {x.kind === "lost" ? "It was found" : "The owner has it"}
                  </button>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="note">Nothing lost, nothing found.</p>
        )}
      </section>
    </main>
  );
}
