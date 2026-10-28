package com.ajalkar.cafe.service;

import com.ajalkar.cafe.entity.CafeKOT;
import java.util.List;

public interface CafeKOTService {
    CafeKOT getKOTById(String id);
    List<CafeKOT> getAllKOTs(String station, String status);
    List<CafeKOT> getAllKOTs(Long businessId, String station, String status);
    CafeKOT updateKOTStatus(String id, String status);
}
