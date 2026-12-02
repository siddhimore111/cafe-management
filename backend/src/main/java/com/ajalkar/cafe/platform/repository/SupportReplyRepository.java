package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.SupportReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportReplyRepository extends JpaRepository<SupportReply, Long> {
    List<SupportReply> findByTicketIdOrderByCreatedAtAsc(Long ticketId);
}
