import React, { useCallback, useEffect, useState } from "react";
import { Tabs, message } from "antd";
import { get, post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import Notifications from "../Notifications";
import SupportRequestsTab from "./tabs/SupportRequestsTab";
import FaqsTab from "./tabs/FaqsTab";
import ContactSupportTab from "./tabs/ContactSupportTab";
import PoliciesTab from "./tabs/PoliciesTab";
import CreateTicketModal from "./modals/CreateTicketModal";
import TicketThreadDrawer from "./modals/TicketThreadDrawer";

const statusTagColor = (st) => {
  const s = String(st || "").toLowerCase();
  if (s === "resolved" || s === "closed") return "green";
  if (s === "in progress") return "gold";
  if (s === "waiting on vendor") return "orange";
  return "blue";
};

export default function HelpSupport() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Bookings & Availability");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState(null);

  const [replyText, setReplyText] = useState("");
  const [replyFile, setReplyFile] = useState(null);
  const [replying, setReplying] = useState(false);

  const fetchTickets = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const resp = await get("/support-tickets", {
        Authorization: "Bearer " + access_token,
      });
      const list = Array.isArray(resp?.data) ? resp.data : [];
      setTickets(list);
      if (activeTicket) {
        const refreshed = list.find((t) => t.id === activeTicket.id);
        if (refreshed) setActiveTicket(refreshed);
      }
    } catch {
      message.error("Could not load support tickets");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line
  }, [access_token]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const resetCreateForm = () => {
    setSubject("");
    setCategory("Bookings & Availability");
    setDescription("");
    setAttachment(null);
  };

  const handleCreateTicket = async () => {
    if (!subject.trim() || !description.trim()) {
      message.warning("Please enter a subject and description");
      return;
    }
    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append("subject", subject.trim());
      fd.append("category", category);
      fd.append("description", description.trim());
      if (attachment) fd.append("attachment", attachment);

      const resp = await post("/support-tickets", fd, {
        Authorization: "Bearer " + access_token,
      });
      message.success(resp?.message || "Support ticket created");
      resetCreateForm();
      setCreateOpen(false);
      await fetchTickets();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not create support ticket");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!activeTicket || !replyText.trim()) return;
    try {
      setReplying(true);
      const fd = new FormData();
      fd.append("message", replyText.trim());
      if (replyFile) fd.append("attachment", replyFile);
      const resp = await post(`/support-tickets/${activeTicket.id}/reply`, fd, {
        Authorization: "Bearer " + access_token,
      });
      if (resp?.data) {
        setActiveTicket(resp.data);
        setTickets((prev) => prev.map((t) => (t.id === resp.data.id ? resp.data : t)));
      }
      setReplyText("");
      setReplyFile(null);
      message.success("Reply sent");
    } catch {
      message.error("Could not send reply");
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="cnr-page">
      <div className="cnr-dash-card">
        <Tabs
          defaultActiveKey="tickets"
          items={[
            {
              key: "tickets",
              label: "Support Requests",
              children: (
                <SupportRequestsTab
                  tickets={tickets}
                  loading={loading}
                  statusTagColor={statusTagColor}
                  onRefresh={fetchTickets}
                  onOpenCreate={() => setCreateOpen(true)}
                  onSelectTicket={setActiveTicket}
                />
              ),
            },
            {
              key: "policies",
              label: "Policies & T&C",
              children: <PoliciesTab />,
            },
            {
              key: "faqs",
              label: "FAQs",
              children: <FaqsTab />,
            },
            {
              key: "contact",
              label: "Contact Support",
              children: <ContactSupportTab accountId={profile?.account_id} />,
            },
            {
              key: "notifications",
              label: "Notifications",
              children: (
                <div className="pt-1">
                  <Notifications embedded />
                </div>
              ),
            },
          ]}
        />
      </div>

      <CreateTicketModal
        open={createOpen}
        category={category}
        onChangeCategory={setCategory}
        subject={subject}
        onChangeSubject={setSubject}
        description={description}
        onChangeDescription={setDescription}
        attachment={attachment}
        onSelectAttachment={setAttachment}
        submitting={submitting}
        onCancel={() => {
          setCreateOpen(false);
          resetCreateForm();
        }}
        onSubmit={handleCreateTicket}
      />

      <TicketThreadDrawer
        ticket={activeTicket}
        statusTagColor={statusTagColor}
        replyText={replyText}
        onChangeReplyText={setReplyText}
        replyFile={replyFile}
        onSelectReplyFile={setReplyFile}
        replying={replying}
        onSendReply={handleSendReply}
        onClose={() => {
          setActiveTicket(null);
          setReplyText("");
          setReplyFile(null);
        }}
      />
    </div>
  );
}
