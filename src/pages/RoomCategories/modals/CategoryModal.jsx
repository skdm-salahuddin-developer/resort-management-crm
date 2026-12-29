import React, { useEffect } from "react";
import { Form, Input, Modal } from "antd";

const { TextArea } = Input;

export default function CategoryModal({
  open,
  editing,
  saving,
  onCancel,
  onSave,
}) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        name: editing?.name || "",
        description: editing?.description || "",
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const vals = await form.validateFields();
      onSave(vals);
    } catch {
      // validation shown inline
    }
  };

  return (
    <Modal
      centered
      open={open}
      title={editing ? "Edit Category" : "Add Category"}
      onCancel={onCancel}
      onOk={handleOk}
      confirmLoading={saving}
      okText={editing ? "Save Changes" : "Add Category"}
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={440}
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="pt-2 cnr-modern-form">
        <Form.Item
          name="name"
          label="Category Name"
          rules={[{ required: true, message: "Enter category name" }]}
        >
          <Input placeholder="e.g., Resort, Hotel, Villa" />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <TextArea rows={3} placeholder="Optional short description" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
