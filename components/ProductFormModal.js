"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Modal, ErrorAlert } from "@/components/ui";
import { FormFields } from "@/components/MasterPage";

const PRODUCT_FIELDS = [
  { name: "category_id", label: "Category", type: "select", required: true, optionsEndpoint: "/categories", hidden: (v) => !!v.parent_id },
  {
    name: "parent_id",
    label: "Main product",
    type: "select",
    placeholder: "None (this is a main product)",
    hint: "Choose one to make this a sub-product, e.g. Visiting Card > Spot UV",
  },
  { name: "name", label: "Product name", required: true },
  { name: "code", label: "Code", placeholder: "Optional, e.g. VC-SUV" },
  { name: "unit", label: "Unit", placeholder: "pcs, sheets, sq.ft…" },
  { name: "sort_order", label: "Display order", type: "number" },
  { name: "description", label: "Description", type: "textarea" },
];

export default function ProductFormModal({ product, presetParent, onClose, onSaved }) {
  const { toast } = useFeedback();
  const isEdit = !!product?.id;
  const [values, setValues] = useState(() => ({
    category_id: product?.category_id ? String(product.category_id) : presetParent ? String(presetParent.category_id) : "",
    parent_id: product?.parent_id ? String(product.parent_id) : presetParent ? String(presetParent.id) : "",
    name: product?.name ?? "",
    code: product?.code ?? "",
    unit: product?.unit ?? "pcs",
    sort_order: String(product?.sort_order ?? 0),
    description: product?.description ?? "",
  }));
  const [options, setOptions] = useState({});
  const parentCategory = useRef({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/categories", { all: 1, is_active: 1 }), api.get("/products", { all: 1, parent_id: "none" })])
      .then(([c, p]) => {
        parentCategory.current = Object.fromEntries(p.data.map((x) => [x.id, x.category_id]));
        setOptions({
          category_id: c.data.map((x) => ({ value: String(x.id), label: x.name })),
          parent_id: p.data
            .filter((x) => x.id !== product?.id)
            .map((x) => ({ value: String(x.id), label: `${x.name} (${x.category_name})` })),
        });
      })
      .catch((err) => setError(err.message));
  }, [product?.id]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    try {
      const body = { ...values };
      if (body.parent_id) body.category_id = parentCategory.current[body.parent_id];
      const res = isEdit ? await api.put(`/products/${product.id}`, body) : await api.post("/products", body);
      toast(isEdit ? "Product updated" : "Product created");
      onSaved(res.data);
      onClose();
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isEdit ? "Edit product" : presetParent ? `Add sub-product to ${presetParent.name}` : "Add product"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit}>
        <ErrorAlert message={error} />
        <FormFields fields={PRODUCT_FIELDS} values={values} setValues={setValues} errors={errors} options={options} />
      </form>
    </Modal>
  );
}
