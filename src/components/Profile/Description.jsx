import { Button, message } from "antd";
import React, { useEffect, useState } from "react";
import RichTextEditor from "react-rte";
import { post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

const Description = ({styleData }) => {
  const [value, setValue] = useState(RichTextEditor.createEmptyValue());
  const [loading, setLoading] = useState(false);
  const { profile } = getProfile();
  const { access_token } = getToken();

  const handleChange = (newValue) => {
    setValue(newValue);
  };

  const handleSubmitForm = async () => {
    try {
      setLoading(true);
      const formData = new FormData();

      formData.append("description", value.toString("html"));
      formData.append("id", profile.account.account_style_id);
      formData.append("_method", "put");

      const header = {
        Authorization: "Bearer " + access_token,
      };

      const resp = await post("/update-style", formData, header);

      if (resp) {
        setLoading(false);
        message.success("Updated successfully");
      }
    } catch (error) {
      setLoading(false);
      console.error(error);
      message.error("Sorry unable to update please try again");
    }
  };

  console.log(styleData?.description)

  useEffect(() => {
    if (styleData?.description) {
      setValue(RichTextEditor.createValueFromString(styleData?.description, "html"));
    }
  }, [styleData]);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5>Room Main Description</h5>
        <Button
          loading={loading}
          onClick={() => handleSubmitForm()}
          style={{ height: 40 }}
          className="bg-success text-white"
        >
          Update
        </Button>
      </div>

      <RichTextEditor
        value={value}
        editorStyle={{
          minHeight: "200px",
          maxHeight: "300px",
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
    </div>
  );
};


export default Description;
