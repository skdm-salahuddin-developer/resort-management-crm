import { Button, message, Modal } from "antd";
import React, { useState } from "react";
import { IoMdAdd } from "react-icons/io";
import RichTextEditor from "react-rte";
import { post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

export default function PolicyAddModal({ listed, onChange }) {
  const [value, setValue] = useState(RichTextEditor.createEmptyValue());
  const [selectedType, setSelectedType] = useState(null);
  const [loading, setLoading] = useState(false);
  const { access_token } = getToken();
  const { profile } = getProfile();

  const handleChange = (newValue) => {
    setValue(newValue);
    if (onChange) {
      // Send the changes up to the parent component as an HTML string.
      onChange(newValue.toString("html"));
    }
  };

  const type = [
    "Room Rules",
    "Cancellation Policy",
    "Things you need to know",
    "Things to do",
  ];
  const [isModalOpen, setIsModalOpen] = useState(false);

  const showModal = () => {
    setIsModalOpen(true);
  };

  const handleOk = () => {
    setIsModalOpen(false);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const header = {
        Authorization: "Bearer " + access_token,
      };

      const formData = new FormData();
      formData.append("title", selectedType);
      formData.append("description", value.toString("html"));
      formData.append("type", "policy");
      formData.append("account_id", profile.account_id);

      const resp = await post("/website-content", formData, header);

      if (resp) {
        handleCancel();
        message.success("Content Uploaded Successfully");
      }
    } catch (error) {
      console.error(error);
      message.error("Content Uploading failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button
        onClick={showModal}
        icon={<IoMdAdd />}
        className="bg-success text-white"
      >
        Add New Policy
      </Button>

      <Modal
        width={900}
        title="Add New Policy"
        centered
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        footer={[
          <Button onClick={handleCancel} className="bg-dark text-white">
            Cancel
          </Button>,
          <Button
            loading={loading}
            onClick={handleSubmit}
            className="bg-success text-white"
          >
            Submit
          </Button>,
        ]}
      >
        <select
          onChange={(e) => setSelectedType(e.target.value)}
          className="w-100 form-select mb-3"
          placeholder="Select Type"
        >
          {type.map(
            (val) =>
              !listed.includes(val) && (
                <option value={val} key={val}>
                  {val}
                </option>
              )
          )}
        </select>

        <RichTextEditor
          value={value}
          editorStyle={{
            minHeight: "200px",
            maxHeight: "200px",
            overflowY: "hidden",
            padding: "10px",
          }}
          onChange={handleChange}
          toolbarConfig={{
            display: [
              "INLINE_STYLE_BUTTONS",
              "BLOCK_TYPE_BUTTONS",
              "BLOCK_TYPE_DROPDOWN",
              "HISTORY_BUTTONS",
            ],
            INLINE_STYLE_BUTTONS: [
              { label: "Bold", style: "BOLD", className: "custom-css-class" },
              { label: "Italic", style: "ITALIC" },
              { label: "Underline", style: "UNDERLINE" },
            ],
            BLOCK_TYPE_DROPDOWN: [
              { label: "Normal", style: "unstyled" },
              { label: "Heading Large", style: "header-one" },
              { label: "Heading Medium", style: "header-two" },
              { label: "Heading Small", style: "header-three" },
            ],
            BLOCK_TYPE_BUTTONS: [
              { label: "UL", style: "unordered-list-item" },
              { label: "OL", style: "ordered-list-item" },
            ],
          }}
        />
      </Modal>
    </div>
  );
}

// Default props to ensure onChange is defined if not passed
PolicyAddModal.defaultProps = {
  onChange: null,
};
