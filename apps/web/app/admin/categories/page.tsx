"use client";
/* Categories — list with item counts; add / edit inline. */
import { useState } from "react";
import type { AdminCategory, AdminCategoryBody } from "@phrase/shared/api";
import { APage, Btn } from "@/components/admin";
import { Icon } from "@/components/icon";
import { ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminCategories, useAdminSaveCategory } from "@/lib/api/hooks";

const BLANK: AdminCategoryBody = { slug: "", nameEn: "", nameBn: "", icon: null };

export default function Categories() {
  const toast = useToast();
  const q = useAdminCategories();
  const save = useAdminSaveCategory();
  const [edit, setEdit] = useState<{ id?: string; body: AdminCategoryBody } | null>(null);
  const open = (c?: AdminCategory) => setEdit(c ? { id: c.id, body: { slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: c.sortOrder } } : { body: { ...BLANK } });
  const submit = () => {
    if (!edit) return;
    const body = { ...edit.body, slug: edit.body.slug || edit.body.nameEn.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
    save.mutate({ id: edit.id, body }, { onSuccess: () => { setEdit(null); toast({ title: "Category saved", icon: "check" }); }, onError: (e) => toast({ title: "Could not save", body: e.message, icon: "x" }) });
  };
  const inp = (k: "nameEn" | "nameBn" | "slug", label: string) => (
    <input className={`ainput${k === "nameBn" ? " bn" : ""}`} aria-label={label} placeholder={label} value={edit?.body[k] ?? ""} onChange={(e) => setEdit((x) => x && { ...x, body: { ...x.body, [k]: e.target.value } })} />
  );
  return (
    <APage crumb="Content / Categories" title="Categories" actions={<Btn icon="plus" onClick={() => open()}>New category</Btn>}>
      {edit && (
        <div className="panel row g10 wrap" style={{ flexDirection: "row", alignItems: "center" }}>
          {inp("nameEn", "Name (English)")}{inp("nameBn", "নাম (বাংলা)")}{inp("slug", "slug (auto)")}
          <div className="grow" /><Btn kind="ghost sm" onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="sm" icon="check" disabled={save.isPending || !edit.body.nameEn || !edit.body.nameBn} onClick={submit}>Save</Btn>
        </div>
      )}
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : (
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th>Name</th><th>বাংলা</th><th>Slug</th><th>Items</th><th style={{ width: 40 }} /></tr></thead>
              <tbody>
                {q.data.items.map((c) => (
                  <tr key={c.id}>
                    <td><b>{c.nameEn}</b></td><td className="bn">{c.nameBn}</td><td className="cap">{c.slug}</td><td>{c.itemCount}</td>
                    <td><button type="button" className="iconbtn" aria-label={`Edit ${c.nameEn}`} onClick={() => open(c)}><Icon name="edit" size={15} color="var(--ink-3)" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </APage>
  );
}
