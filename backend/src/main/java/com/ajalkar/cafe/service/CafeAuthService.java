package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.LoginRequestDto;
import com.ajalkar.cafe.dto.LoginResponseDto;
import com.ajalkar.cafe.dto.RegisterUserRequestDto;
import com.ajalkar.cafe.dto.UserDto;

import java.util.List;

public interface CafeAuthService {
    LoginResponseDto login(LoginRequestDto request);
    LoginResponseDto register(RegisterUserRequestDto request);
    List<UserDto> getUsers(Long businessId);
}
