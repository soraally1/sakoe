"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NotchedInput } from "@/components/NotchedInput";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { lookupUser } from "@/lib/api";
import { formatShortRupiah } from "@/lib/format";
import {
  saveSplitBillDraft,
  type SplitFriend,
} from "@/lib/paymentStore";

const INITIAL_INVITE_FRIEND: SplitFriend[] = [];

export function SplitBillInviteClient() {
  const router = useRouter();
  const [friendIdInput, setFriendIdInput] = useState("");
  const [friends, setFriends] = useState<SplitFriend[]>(INITIAL_INVITE_FRIEND);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAddFriend = async () => {
    setErrorMsg("");
    const id = friendIdInput.trim();
    if (!id) {
      setErrorMsg("Masukkan Id Teman terlebih dahulu.");
      return;
    }
    if (friends.some((f) => f.id === id)) {
      setErrorMsg("Teman dengan ID tersebut sudah ditambahkan.");
      return;
    }

    setAdding(true);
    try {
      const found = await lookupUser(id);
      if (!found) {
        setErrorMsg("Id teman tidak ditemukan.");
        return;
      }
      if (friends.some((f) => f.id === found.id)) {
        setErrorMsg("Teman dengan ID tersebut sudah ditambahkan.");
        return;
      }
      const nextFriend: SplitFriend = {
        id: found.id,
        username: found.username,
        amount: 10000,
      };
      setFriends((prev) => [...prev, nextFriend]);
      setFriendIdInput("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mencari teman."
      );
    } finally {
      setAdding(false);
    }
  };

  const handleAmountChange = (id: string, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    const parsed = digits ? Number.parseInt(digits, 10) : 0;
    setFriends((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, amount: Number.isFinite(parsed) ? parsed : 0 } : f
      )
    );
  };

  const handleRemoveFriend = (id: string) => {
    setErrorMsg("");
    setFriends((prev) => prev.filter((f) => f.id !== id));
  };

  const handleConfirm = () => {
    setErrorMsg("");
    if (friends.length === 0) {
      setErrorMsg("Tambahkan minimal 1 teman untuk Split Bill.");
      return;
    }
    saveSplitBillDraft(friends);
    router.push("/split-bill/konfirmasi");
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/" />

      <div className="mt-8 flex flex-1 flex-col">
        <h1 className="text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
          Invite Teman
          <br />
          Pembayaran Kamu!
        </h1>

        <div className="mt-6 flex flex-col">
          <NotchedInput
            id="split-friend-id"
            name="friendId"
            label="Id Teman"
            inputMode="numeric"
            autoComplete="off"
            value={friendIdInput}
            onChange={(e) => {
              setErrorMsg("");
              setFriendIdInput(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleAddFriend();
              }
            }}
          />

          <button
            type="button"
            onClick={handleAddFriend}
            disabled={adding}
            className="mt-3 self-end rounded-full border-2 border-[#0B43E6] px-5 py-1 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] disabled:opacity-50 active:scale-[0.98] cursor-pointer"
          >
            {adding ? "Mencari..." : "Tambah"}
          </button>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-2 text-[12px] font-semibold text-[#DC2626]">
            {errorMsg}
          </p>
        )}

        <ul className="mt-8 flex flex-col gap-5">
          {friends.map((friend) => (
            <li
              key={friend.id}
              className="flex items-center justify-between gap-3 px-2"
            >
              <ReceiverBadge username={friend.username} id={friend.id} />

              <div className="flex items-center gap-2">
                {editingId === friend.id ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Nominal ${friend.username}`}
                    value={friend.amount > 0 ? String(friend.amount) : ""}
                    onChange={(e) =>
                      handleAmountChange(friend.id, e.target.value)
                    }
                    onBlur={() => setEditingId(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingId(null);
                    }}
                    autoFocus
                    className="w-24 rounded-full border-2 border-[#0B43E6] px-2.5 py-0.5 text-right text-[14px] font-extrabold text-[#0B43E6] focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingId(friend.id)}
                    title="Ubah nominal patungan"
                    className="text-[22px] font-extrabold tracking-tight text-[#0B43E6] hover:underline cursor-pointer"
                  >
                    {formatShortRupiah(friend.amount)}
                  </button>
                )}

                {friends.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveFriend(friend.id)}
                    aria-label={`Hapus ${friend.username}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-[#94A3B8] hover:bg-[#EEF3FF] hover:text-[#DC2626] cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={handleConfirm}
          className="mt-auto pt-8 self-end cursor-pointer"
        >
          <span className="inline-block rounded-full border-2 border-[#0B43E6] px-6 py-1 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] active:scale-[0.98]">
            Konfirm
          </span>
        </button>
      </div>
    </main>
  );
}
